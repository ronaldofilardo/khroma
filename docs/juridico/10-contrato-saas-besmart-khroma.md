# Contrato (f) — Licenciamento SaaS do CRM & Integração Omni (BE SMART LTDA ↔ KHROMA)

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.1 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB (e consultoria tributária). Não constitui parecer jurídico. Preencher campos `[●]` e validar itens `⚖` antes da promoção para `VIGENTE`.

---

## Cláusula 1 — Partes e Definições
**LICENCIANTE / DESENVOLVEDORA:** **BE SMART LTDA** (nome fantasia **Omni Sistemas**), inscrita no CNPJ sob o nº **55.405.487/0001-84**, com sede na **Av. República Argentina, 2773 – Portão, Curitiba/PR, CEP: 80610-265**, e-mail oficial **[●]** ("BE SMART" ou "Omni Sistemas").
**LICENCIADA / OPERADORA COMERCIAL:** **[● razão social da KHROMA]**, inscrita no CNPJ sob o nº **[●]**, com sede em **[● endereço completo]**, representada por **[●]**, e-mail oficial **[●]** ("KHROMA").

**Definições:** Plataforma (software **KHROMA CRM**, desenvolvido e mantido pela BE SMART); Integração Omni (serviços e APIs próprias da Omni Sistemas integrados ao CRM); Usuário/Assinatura (conta/licença ativa utilizada na operação comercial); Anexo DPA (`ANEXO_OPERADOR_DADOS`).

---

## Cláusula 2 — Objeto e Arquitetura da Relação
2.1. O presente contrato regula:
a) o **licenciamento de uso e operação comercial** (modelo SaaS) do software **KHROMA CRM** pela BE SMART à KHROMA, para gestão de Gestores, Coordenadores, Integradores, Funcionários, Estoquistas e clientes finais;
b) a **operação e disponibilização da integração técnica própria Omni**, pertencente à BE SMART LTDA (Omni Sistemas), não integrante do contrato de fornecedores terceiros (Contrato (a)).
2.2. A BE SMART atua exclusivamente como **desenvolvedora, licenciante de software e operadora/suboperadora técnica**. A relação comercial com Gestores, Integradores e fornecedores terceiros (Contratos (a), (b) e (c)) é conduzida diretamente pela KHROMA (perfil `SUPORTE`).
2.3. As partes são pessoas jurídicas independentes, sem sociedade, consórcio, joint venture, vínculo empregatício ou franquia.

---

## Cláusula 3 — Remuneração por Usuário/Assinatura, Repasse Omni e Nota Fiscal
3.1. **Licenciamento SaaS:** Pela licença de uso da Plataforma, a KHROMA pagará à BE SMART o valor mensal calculado por **usuário/assinatura ativa** (ou faixa contratada), conforme tabela do **Anexo I**.
3.2. **Repasse da Integração Omni:** Os valores devidos à BE SMART em razão do uso da **integração própria Omni** serão apurados mensalmente com base nas licenças/serviços efetivamente liquidados e repassados pela KHROMA conforme o **Anexo I**.
3.3. **Pagamento mediante Nota Fiscal (sem split automático):** Em alinhamento à regra operacional vigente (D-12), não há split automático na liquidação do gateway. A KHROMA realiza o pagamento das assinaturas SaaS e dos repasses da integração Omni diretamente à BE SMART, **mediante emissão de Nota Fiscal** correspondente (com observância das retenções tributárias aplicáveis `⚖` — validar CNAE/ISS com tributarista).
3.4. **Reajuste:** Periodicidade mínima anual (Lei nº 10.192/2001), pelo índice **IPCA (IBGE)**, mediante aviso prévio de **30 (trinta) dias**.
3.5. **Mora:** O atraso sujeita o valor devido a multa moratória de **2%** + juros legais na forma do **art. 406 do Código Civil (redação da Lei nº 14.905/2024)** e correção monetária pelo **IPCA** *(sem cumulação de índices ou bis in idem; alternativa de juros moratórios de 1% a.m. + IPCA quando expressamente pactuado `⚖`)*.

---

## Cláusula 4 — Propriedade Intelectual (Separação Software vs. Marca)
4.1. O código-fonte, arquitetura, banco de dados estrutural, APIs, documentação técnica e evolução tecnológica do CRM, bem como a marca **Omni Sistemas**, pertencem exclusivamente à **BE SMART LTDA**.
4.2. A marca comercial **KHROMA** e a carteira comercial de Gestores, Integradores e relacionamentos comerciais pertencem à **KHROMA**.
4.3. É vedado à KHROMA realizar engenharia reversa, descompilar, sublicenciar o software como produto próprio autônomo fora da operação autorizada ou remover avisos de titularidade técnica.

---

## Cláusula 5 — Níveis de Serviço (SLA), Manutenção e Suporte de 3º Nível
5.1. A BE SMART presta **suporte técnico de 3º nível**, correção de bugs críticos e manutenção evolutiva da Plataforma e da integração Omni, conforme indicadores de SLA do **Anexo II**.
5.2. O atendimento de 1º e 2º nível aos Gestores, Integradores e usuários da rede compete à equipe `SUPORTE` da KHROMA.
5.3. Manutenções programadas serão comunicadas com antecedência mínima de **[● 48]** horas, salvo correções emergenciais de segurança.

---

## Cláusula 6 — Proteção de Dados Pessoais (LGPD — Cadeia de Suboperação)
6.1. **Dados dos consumidores finais:** O **Integrador** é o único controlador; a **KHROMA** é operadora direta; a **BE SMART LTDA (Omni Sistemas)** atua como **suboperadora técnica de software e infraestrutura**, remetendo dinamicamente aos **Apêndices B e C do Anexo DPA (`ANEXO_OPERADOR_DADOS`)** quanto a medidas de segurança (incluindo custódia técnica das credenciais cifradas `apiKeyEncrypted` em `INTEGRADOR_ASAAS`), regiões confirmadas (`sa-east-1`/`gru1`), subcontratados e serviços externos sem PII.
6.2. **Dados de usuários parceiros, representantes e leads:** A **KHROMA** é controladora; a **BE SMART LTDA (Omni Sistemas)** atua como **operadora técnica**.
6.3. **Dados não tratados:** A Plataforma não processa imagem, vídeo, áudio, biometria nem dados de saúde; é vedada a inserção desses dados em campos livres ou anexos.
6.4. **Incidentes:** Em caso de incidente relevante, a BE SMART notifica a KHROMA em **24h–48h** da ciência, viabilizando a comunicação ao Integrador controlador e, por este, no **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral de 3 dias úteis).
6.5. **Retenção e encerramento:** Logs técnicos e de acesso são retidos por **12 meses** (mínimo legal 6 meses — Marco Civil art. 15). Registros contratuais e provas de aceite seguem o prazo prescricional/fiscal (vigência + 5 anos). Ao término, dados operacionais são exportados/devolvidos à KHROMA e eliminados em até **30 dias** (backups em ciclo de até **90 dias**).

---

## Cláusula 7 — Confidencialidade e Segurança da Informação
As partes mantêm sigilo sobre informações técnicas, comerciais, preços e bases de dados durante a vigência e por **[● 3]** anos após o término, adotando criptografia em trânsito (TLS), hash `argon2id`, RBAC, RLS (inclusive em compliance), `AuditLog` append-only e criptografia AES-256-GCM conforme Apêndice B do DPA.

---

## Cláusula 8 — Responsabilidade e Ressalvas Obrigatórias
8.1. Salvo as ressalvas abaixo, eventual limitação de responsabilidade contratual entre as partes será fixada no limite de **[● 12]** meses de mensalidades pagas.
8.2. **Exclusão de teto:** **Não ficam sujeitos a qualquer limitação ou teto indenizatório** os danos decorrentes de **dolo, fraude, violação de sigilo, infração de propriedade intelectual ou incidentes graves de dados pessoais** imputáveis à parte culpada.

---

## Cláusula 9 — Prazo, Rescisão e Transição
9.1. Vigência inicial de **[● 12/24]** meses, com renovação automática salvo aviso prévio escrito de **[● 30/60]** dias.
9.2. Rescisão imediata por justa causa em caso de inadimplência não sanada após **[● 15]** dias de notificação, fraude, violação grave de segurança/dados ou falência.
9.3. Encerrado o contrato, a BE SMART garantirá prazo de transição e exportação estruturada da base comercial da KHROMA e dos clientes dos Integradores por até **[● 60/90]** dias.

---

## Cláusula 10 — Disposições Gerais, Prova Eletrônica e Foro
10.1. Conformidade anticorrupção (Lei nº 12.846/2013) e prevenção à lavagem de dinheiro.
10.2. Aceite/assinatura eletrônica conforme Lei nº 14.063/2020 `⚖` (avaliar assinatura avançada/ICP-Brasil ou testemunhas para executividade).
10.3. Aplica-se a lei brasileira. Eventuais conflitos serão submetidos previamente a **mediação**; frustrada, fica eleito o foro da comarca de **Curitiba/PR**.

---

## Anexos
- **Anexo I:** Tabela de valores por usuário/assinatura SaaS e regras de apuração/repasse da integração Omni (via NF).
- **Anexo II:** SLA, disponibilidade e canais de suporte de 3º nível.
- **Anexo III:** Anexo Comum de Operador de Dados (`ANEXO_OPERADOR_DADOS`).
