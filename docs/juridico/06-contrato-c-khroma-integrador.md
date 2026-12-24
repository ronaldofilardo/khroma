# Contrato (c) — KHROMA ↔ Integrador (Contrato-Mãe)

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB (e tributarista). Não constitui parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de `VIGENTE`.

---

## Cláusula 1 — Partes, Definições e Precedência
**KHROMA:** **[● razão social da KHROMA]**, CNPJ nº **[●]**, sede em **[●]**, e-mail oficial **[●]**.
**INTEGRADORA:** **[● razão social da PJ Integradora]**, CNPJ nº **[●]**, sede em **[●]**, representada por **[●]**, e-mail oficial **[●]**.

**Ordem de precedência:** (1) este Contrato-Mãe e Anexos congelados; (2) Aditivo de Adesão à Carteira — Contrato (d), se aplicável; (3) `ANEXO_OPERADOR_DADOS` (DPA); (4) Política de Privacidade; (5) Termos Gerais e Anexo C (`TERMOS_ANEXO_INTEGRADOR`).

---

## Cláusula 2 — Objeto, Natureza e Vínculo com o Gestor
2.1. Regula a revenda e licenciamento de produtos e serviços do catálogo KHROMA pela INTEGRADORA aos seus clientes finais, o acesso ao KHROMA CRM, o **comodato gratuito acessório de equipamentos (CC art. 579)** e o tratamento de dados pessoais.
2.2. Partes independentes, sem vínculo empregatício, sociedade, representação comercial ou franquia (Lei nº 13.966/2019). `⚖` Confirmar enquadramento (revenda, distribuição ou agência) e exclusividade por DDD.
2.3. Quando vinculada a um Gestor (`Organization.managerId !== null`), a INTEGRADORA adere à Carteira via **Aditivo — Contrato (d)** (`CONTRATO_GESTOR_INTEGRADOR`). Trocas de Gestor preservam integralmente o histórico; em conflito, prevalece este Contrato-Mãe.

---

## Cláusula 3 — Condições Comerciais, Reajuste e Direitos de Uso
3.1. Preços de tabela KHROMA e parâmetros individuais da INTEGRADORA (`commissionPercent`, `paymentFlow`, `usesAsaas`, `settlementDay`, `managerId`) são congelados no aceite (`commercialSnapshot` + `snapshotSha256`) como **Anexo I**.
3.2. A INTEGRADORA define livremente o preço final ao cliente (vedada fixação vertical).
3.3. Reajuste anual pelo **IPCA (IBGE)** com aviso prévio de **30 dias** (Lei nº 10.192/2001).
3.4. Cada **Direito de Uso** é individual e 1:1 por pessoa física; o saldo disponível é o contratado menos os ativos.

---

## Cláusula 4 — Faturamento, Canal de Recebimento e Sem Split
4.1. Cobrança antecipada do período seguinte, data de corte, `dueDay` escolhido e pró-rata nos primeiros ciclos.
4.2. Canal de recebimento: **`OWN`** (cobrança própria fora do CRM), **`ASAAS`** (conta KHROMA, D-12 sem split automático; taxa operacional paga pelo consumidor final e informada antes da contratação) ou **`INTEGRADOR_ASAAS`** (conta Asaas própria da INTEGRADORA, integrada via credencial `apiKeyEncrypted` em AES-256-GCM; cobrança emitida em nome da INTEGRADORA, com sigilo comercial dos valores cobrados perante o `GESTOR`, que visualiza apenas saúde financeira agregada).
4.3. Liberação de equipamentos condicionada à quitação prévia aplicável.
4.4. Mora: multa de **2%** + juros legais (CC art. 406, Lei nº 14.905/2024) e correção pelo IPCA *(sem bis in idem; alternativa 1% a.m. + IPCA quando pactuado `⚖`)*.
4.5. `⚖` Validar eventual mandato de cobrança / repasse (aplicável apenas ao canal `ASAAS` KHROMA) e tratamento tributário de arrecadação em conta única.

---

## Cláusula 5 — Comodato de Equipamentos, Custódia e RMA
5.1. Os equipamentos cedidos em vínculo acessório à prestação dos serviços/licenciamento são enquadrados nesta minuta como **comodato gratuito (CC art. 579)**, permanecendo de propriedade da KHROMA ou do fornecedor titular.
5.2. `⚖` **Alerta crítico para jurídico e tributarista:** o sistema atualmente registra **`ComodatoCharge` / `ComodatoPriceVersion` (`price24/36/48`)** com cobrança destacada e multa de 20% em `ComodatoWithdrawal`. Antes da promoção para `VIGENTE`, alinhar o modelo operacional/fiscal (embutir o custo no serviço/licença para preservar o comodato gratuito real, ou reclassificar contratualmente como locação de bem móvel).
5.3. A INTEGRADORA responde pela guarda, inventário, número de série e conservação; perdas ou mau uso geram indenização. RMA, baixas e devolução/retirada (`ComodatoWithdrawal`) seguem o **Anexo V**.

---

## Cláusula 6 — Inadimplência, Suspensão (*Fail-Safe*) e Rescisão
6.1. Notificação prévia com prazo de **[● dias conforme DelinquencyPolicy]** antes de suspensão por inadimplência.
6.2. **Segurança física (*fail-safe*):** em sistemas de controle de acesso (condomínios e indústrias), qualquer bloqueio operacional exige **procedimento de contingência (*fail-safe*) documentado**, preservando rotas de fuga, saídas de emergência e segurança física das pessoas.
6.3. Rescisão imediata por justa causa (fraude, violação de dados, desvio de equipamentos) ou imotivada com aviso de **[● 30]** dias. Na saída, devolução de equipamentos e transição ordenada dos clientes sem perda de histórico.

---

## Cláusula 7 — Obrigações perante o Cliente Final e Trabalhistas
7.1. Utilizar a minuta adequada do **Contrato (e)** (`CONTRATO_CONSUMIDOR` ou `CONTRATO_CONSUMIDOR_EMPRESARIAL`), cumprir CDC (quando aplicável), garantias legais (30/90 dias — art. 26) e arrependimento (7 dias — art. 49).
7.2. Responder pelos atos de seus `FUNCIONARIO`s, com credenciais individuais e revogação no desligamento. **Aviso trabalhista:** a responsabilidade civil perante a Plataforma **não substitui** as obrigações trabalhistas da INTEGRADORA (política interna, aviso prévio de geolocalização e controle de jornada).
7.3. Reconhecer a responsabilidade solidária da cadeia (CDC arts. 12–18) com direito de regresso conforme a origem do defeito.

---

## Cláusula 8 — Proteção de Dados Pessoais (LGPD)
8.1. A INTEGRADORA é a **única controladora** dos Dados do Consumidor; a KHROMA é **operadora** (`ANEXO_OPERADOR_DADOS`); a **BE SMART LTDA (Omni Sistemas)** é **suboperadora técnica** de software/infraestrutura; o **Gestor** da carteira é **suboperador vinculado por autorização expressa do Controlador** (sem acesso a `Charge.totalAmount` no canal `INTEGRADOR_ASAAS`); e o **Asaas** atua como **controlador independente** no canal `ASAAS` KHROMA ou como **operador de pagamento da INTEGRADORA** no canal `INTEGRADOR_ASAAS` (envio de `name`, `cpfCnpj`, `email` e `phone` sob instrução da INTEGRADORA via `apiKeyEncrypted`, sem prejuízo de deveres regulatórios/PLD próprios). `Charge.totalAmount` e `AuditLog` são retidos por **5 anos** para salvaguarda fiscal e auditoria (`⚖` conforme Cl. 7 do DPA).
8.2. Autoriza acesso do `SUPORTE` da KHROMA e do `GESTOR` da carteira (CPF/CNPJ e geolocalização) para as finalidades do DPA, com registro em `AuditLog`.
8.3. **Vedação expressa:** proibido inserir **imagem, vídeo, áudio, biometria ou dados de saúde** em campos livres ou anexos do CRM.
8.4. **Incidentes:** comunicação à INTEGRADORA em **24h–48h** da ciência pelo operador/suboperador; avaliação e comunicação à ANPD e titulares pela INTEGRADORA no **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis).

---

## Cláusula 9 — PI, Sigilo, Responsabilidade e Foro
9.1. Licença de marca limitada; sigilo por **[● 3]** anos pós-término.
9.2. **Ressalva expressa de responsabilidade:** **dolo, fraude, violação de sigilo e incidentes graves de dados pessoais não ficam sujeitos a limitação ou teto indenizatório**, sem prejuízo da não limitação de direitos indisponíveis do consumidor e da LGPD.
9.3. Anticorrupção (Lei nº 12.846/2013); prova eletrônica com `commercialSnapshot` e `proofHmac` (Lei nº 14.063/2020 `⚖`).
9.4. Lei brasileira; **mediação prévia**; frustrada, foro da comarca de **Curitiba/PR**.

---

## Anexos
- **Anexo I:** Condições comerciais (`commercialSnapshot`).
- **Anexo II:** Tabela de preços, prazos e regras vigentes de catálogo (incluindo restrição de serviços complementares à categoria `CAMERA` e separação `KMC-0101` vs. `KMS-0101` — máx. 1× por conta).
- **Anexo III:** `ANEXO_OPERADOR_DADOS` (DPA).
- **Anexo IV:** Cadeia de suboperação (Apêndice C do DPA).
- **Anexo V:** Regras de comodato, custódia, RMA e retirada.
- **Anexo VI:** Termos Gerais e Anexo C (`TERMOS_ANEXO_INTEGRADOR`).
- **Anexo VII:** Minutas do Contrato (e) Consumidor e Empresarial + Aviso + Termo Direito de Uso.
- **Anexo VIII:** Dados do Gestor da Carteira (quando houver `managerId`).


---

## Cláusula Adicional — Check-in de Geolocalização e Confidencialidade de Planta Interna
1. **Obrigação de check-in pré-ativação:** a Integradora obriga-se a realizar (por si ou por seu `FUNCIONARIO` autorizado) o check-in sob demanda de geolocalização do **Local de Instalação** acompanhado de prova de presença do equipamento (QR Code local, número de série ou lista em lote quando permitido) entre a instalação física e a ativação da licença pelo `SUPORTE`.
2. **Retenção até validação:** equipamentos com pagamento confirmado sem check-in válido permanecem retidos no estado `AGUARDANDO_LOCALIZACAO`, sem liberação operacional nem emissão de sinal de ativação, salvo exceção justificada e auditada concedida pelo `SUPORTE`.
3. **Uso vedado:** é vedado à Integradora utilizar dados de check-in ou de localização da Plataforma para controle de jornada ou monitoramento contínuo de seus colaboradores.
4. **Confidencialidade de pontos internos:** o detalhamento de subdivisões e pontos internos de instalação (torre, andar, setor, ambiente) constitui informação sensível de segurança física do Cliente e deve ser tratado sob estrito sigilo.
5. **Troca, RMA e retirada:** toda reinstalação, troca de número de série, RMA ou retirada exige novo check-in de geolocalização; os dados do vínculo anterior são limpos automaticamente.
