# Contrato (e) — Integrador ↔ Cliente — Minuta Consumidor (`CONTRATO_CONSUMIDOR`)

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB. Não constitui parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de `VIGENTE`.

**Aplicação:** Contas **`RESIDENCIA`** e, por cautela protetiva, **`CONDOMINIO`** residencial ou misto (`ConsumerAccountKind`), sob proteção integral do CDC (Lei nº 8.078/1990). `⚖` Para **condomínios estritamente empresariais/corporativos**, avaliar enquadramento caso a caso quanto à aplicação do CDC ou da Minuta Empresarial (`09`).

---

## Cláusula 1 — Partes e Cadeia Tecnológica
**CONTRATADA (INTEGRADORA):** **[● razão social da Integradora]**, CNPJ nº **[●]**, endereço **[●]**, SAC **[● telefone / e-mail / WhatsApp]**.
**CONTRATANTE (CLIENTE):** **[● nome / denominação do condomínio]**, CPF/CNPJ nº **[●]**, endereço **[●]**, e-mail **[●]**, telefone **[●]**.
**Cadeia informativa:** plataforma **KHROMA CRM** (operadora de dados), software licenciado por **BE SMART LTDA (Omni Sistemas)** (suboperadora técnica), fornecedores indicados no Anexo I e instituição **Asaas** (quando selecionado o canal Asaas).

---

## Cláusula 2 — Objeto e Prazo
2.1. Prestação dos serviços de **[● descrição clara]**, com **[● quantidade]** **Direito(s) de Uso** individual(is) (1:1 por pessoa física), instalação (quando aplicável) e **comodato gratuito acessório** dos equipamentos descritos no **Anexo I**.
2.2. **Prazo inicial:** **[● 12 / 24 / 36 / 48]** meses (`contract_term_months`), contados da ativação. O que está incluído e excluído consta em destaque no **Anexo I** (CDC, arts. 31 e 46).

---

## Cláusula 3 — Preço, Taxa Asaas, Reajuste e Mora
3.1. **Valor mensal dos serviços e licenciamento:** **R$ [●]**, com vencimento todo dia **[● `dueDay`]**, via canal **`[● OWN ou ASAAS]`**. *(Os equipamentos listados no Anexo I integram o contrato em regime de comodato gratuito acessório — ver Cláusula 4 e alerta `⚖`.)*
3.2. **Taxa operacional Asaas (transparência prévia):** No canal **Asaas**, incide a taxa fixa de **R$ [●]** por transação liquidada, acrescida à cobrança e paga pelo CLIENTE, informada antes da contratação (sem split oculto, D-12).
3.3. **Pró-rata:** primeiro ciclo proporcional aos dias disponibilizados, com demonstrativo prévio.
3.4. **Reajuste:** anual (Lei nº 10.192/2001), pelo **IPCA (IBGE)**, aviso prévio de **30 dias**.
3.5. **Mora:** multa de **2%** (CDC, art. 52, §1º) + juros legais (CC art. 406, Lei nº 14.905/2024) e correção pelo IPCA *(sem bis in idem; alternativa 1% a.m. + IPCA quando pactuado `⚖`)*.

---

## Cláusula 4 — Comodato de Equipamentos
4.1. Os equipamentos disponibilizados para execução dos serviços permanecem de propriedade da CONTRATADA ou de seus fornecedores em regime de **comodato gratuito acessório (CC art. 579)**.
4.2. `⚖` **Alerta crítico (jurídico e tributário):** caso o sistema ou cobrança comercial destaque parcela própria de equipamento (`ComodatoCharge` / `price24/36/48` e multa de 20% em `ComodatoWithdrawal`), há risco de reclassificação para locação de bem móvel; validar e alinhar antes de promover para `VIGENTE`.
4.3. O CLIENTE zela pela guarda, conservação e uso correto, respondendo por mau uso ou extravio. Ao término, devolve ou disponibiliza para retirada em até **[● 15]** dias úteis (**Anexo V**).

---

## Cláusula 5 — Instalação, Garantias e Arrependimento
5.1. Instalação em até **[●]** dias úteis após contratação e liberação de acesso.
5.2. **Garantia legal:** **30 dias** (não duráveis) e **90 dias** (duráveis) — CDC, art. 26 — somada à garantia contratual do **Anexo I**.
5.3. **Direito de arrependimento (CDC, art. 49):** em contratações fora do estabelecimento (internet, telefone, aplicativo ou visita), o CLIENTE pode desistir em até **7 (sete) dias corridos**, com devolução integral dos valores pagos.

---

## Cláusula 6 — Fidelidade, Sem Renovação Automática Onerosa e Cancelamento
6.1. **Fidelidade (quando houver benefício):** multa exclusivamente **proporcional ao tempo restante** e ao desconto/investimento concedido, jamais aplicada por falha da CONTRATADA (CDC, art. 51, IV).
6.2. **Sem renovação automática onerosa (CDC arts. 39 e 51):** findo o prazo inicial, eventual nova fidelidade depende de **confirmação expressa** do CLIENTE. Sem manifestação expressa, o contrato segue por **prazo indeterminado, sem nova fidelidade e com cancelamento livre sem multa**.
6.3. **Cancelamento facilitado:** permitido pelos mesmos canais digitais de atendimento (e-mail, app ou WhatsApp), sem exigir ligação telefônica.

---

## Cláusula 7 — Inadimplência, *Fail-Safe* e Cobrança
7.1. Notificação prévia com prazo de **[●]** dias antes de qualquer suspensão.
7.2. **Contingência de segurança física (*fail-safe*):** em sistemas de controle de acesso (especialmente condomínios), a suspensão observará **procedimento documentado de contingência (*fail-safe*)**, sem bloquear saídas de emergência ou comprometer a integridade física.
7.3. Cobrança sem constrangimento (CDC, art. 42) e cadastro restritivo apenas com comunicação prévia (CDC, art. 43, §2º).

---

## Cláusula 8 — Aviso de Privacidade Integrado (LGPD, art. 9º)
8.1. **Controladora:** a **CONTRATADA (INTEGRADORA)** é a única controladora dos dados pessoais (nome, CPF/CNPJ armazenados exclusivamente cifrados em `document_encrypted`/`document_hash` e `responsible_cpf_encrypted`/`responsible_cpf_hash` sem colunas em texto puro desde `74889ab`, contato, endereço, geolocalização de instalação e histórico contratual/financeiro).
8.2. **Cadeia de tratamento:** **KHROMA CRM** (operadora); **BE SMART LTDA / Omni Sistemas** (suboperadora técnica de software/infraestrutura); **Gestor da Carteira** (**suboperador vinculado por autorização expressa do Controlador**, sem acesso aos valores cobrados em `INTEGRADOR_ASAAS`); **Asaas** (**controlador independente** no canal `ASAAS` KHROMA ou **operador de pagamento da INTEGRADORA** no canal `INTEGRADOR_ASAAS`, com envio de `nome`, `CPF/CNPJ`, `e-mail` e `telefone` em nome da INTEGRADORA).
8.3. **Dados vedados:** o CRM não processa imagem, vídeo, áudio, biometria nem dados de saúde; eventual tratamento em equipamento específico exigirá termo próprio (LGPD, art. 11).
8.4. **Direitos, incidentes e retenção:** pedidos pelo e-mail **[● dpo/contato da Integradora]** com resposta em até **15 dias** (LGPD, art. 19, II). Incidentes relevantes: comunicação pelo operador em 24h–48h e pelo controlador no **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis). Logs técnicos: 12 meses; registros contratuais/fiscais: vigência + 5 anos; eliminação de dados operacionais em até 30 dias pós-término (backups até 90 dias).
8.5. **Troca de Integrador:** transferência condicionada a aviso prévio e respeito aos direitos do titular.
8.6. **Menores (`AUTORIZACAO_RESPONSAVEL`):** exige consentimento específico e verificado do pai, mãe ou tutor legal (`GuardianLink`, LGPD art. 14) `⚖`.

---

## Cláusula 9 — Responsabilidade e Foro
9.1. Nenhuma cláusula exclui responsabilidade legal por vícios ou defeitos (CDC, art. 25).
9.2. **Foro:** **domicílio do consumidor** (CDC, art. 101, I), **sem arbitragem imposta**.
9.3. Cópia integral entregue no aceite eletrônico; cláusulas restritivas destacadas (CDC, art. 54, §4º).

---

## Anexos
- **Anexo I:** Produtos, equipamentos em comodato, Direitos de Uso, garantias e requisitos.
- **Anexo II:** Tabela de preços, taxa Asaas, pró-rata e IPCA.
- **Anexo III — Termo Curto da Pessoa com Direito de Uso (`TERMO_DIREITO_USO`):** uso pessoal/intransferível; Integradora controladora; suporte operado por KHROMA e suboperação técnica BE SMART LTDA (Omni Sistemas) + Gestor suboperador vinculado; direitos LGPD em **[● e-mail da Integradora]**; menor exige `AUTORIZACAO_RESPONSAVEL`.
- **Anexo IV:** `AUTORIZACAO_RESPONSAVEL` (`GuardianLink`, se houver menor).
- **Anexo V:** Termo de Entrega, Instalação e Devolução em Comodato.


---

## Cláusula Adicional — Geolocalização da Instalação, Prazo de Ativação e Imagens
1. **Localização do equipamento:** o Cliente fica ciente de que, para comprovar a instalação e viabilizar suporte, manutenção e devolução de equipamento em comodato, a Integradora registra a posição geográfica aproximada (GPS e raio) do imóvel/local no momento da instalação e a confere em visitas técnicas sob demanda, sem rastreamento contínuo de pessoas.
2. **Ativação condicionada à instalação validada (CDC):** a ativação operacional da licença depende da confirmação do pagamento pelo `SUPORTE` e do check-in de instalação realizado pela Integradora no local (prazo operacional de referência de até 48 horas após a confirmação do pagamento, ressalvada exceção justificada). Caso a indisponibilidade do serviço ultrapasse o prazo sem culpa do Cliente, aplica-se crédito proporcional ou estorno nos termos do Código de Defesa do Consumidor.
3. **Visualização em mapa externo:** o acesso ao link de mapa pela equipe autorizada pode abrir serviço de terceiros (Google Maps), com transmissão das coordenadas do local ao respectivo provedor.
4. **Zero processamento de imagens pela Plataforma:** o CRM gerencia exclusivamente licenciamento, cobrança e localização cadastral dos equipamentos, **não processando, armazenando nem transmitindo imagens ou vídeos** captados pelas câmeras. A responsabilidade por enquadramento, área pública/vizinhos e tratamento das imagens é exclusiva de quem opera o equipamento e do respectivo fornecedor de monitoramento.
5. **Sigilo da planta interna:** eventuais subdivisões e pontos internos de instalação são confidenciais e restritos à Integradora, à equipe técnica autorizada e ao `SUPORTE`, não sendo exibidos ao Gestor comercial da carteira.
