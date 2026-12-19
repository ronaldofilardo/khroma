/* eslint-disable max-lines -- ste-exception R-03: conteúdo textual declarativo do manual */
import type { AcademyPage } from '../types';

export const SUPORTE_PAGE: AcademyPage = {
  slug: 'suporte',
  kind: 'profile',
  title: 'Manual do Suporte Global',
  description:
    'Operação completa da plataforma: leads, roteamento, rede comercial, faturamento, estoque, compliance e auditoria.',
  icon: 'life-buoy',
  pills: ['SUPORTE', 'Acesso restrito', 'Todas as abas'],
  summary:
    'O SUPORTE administra o ecossistema inteiro: recebe os leads da landing page, roteia por DDD, cadastra gestores e integradores, emite e quita cobranças, gera os lotes de distribuição e cuida do estoque físico.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral & indicadores globais (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'A home do SUPORTE mostra a saúde do ecossistema: nº de gestores, integradores totais, distribuidores, carteiras em custódia direta e como cada integrador recebe pagamento (via Asaas ou cobrança própria).',
            'Quando há integradores em custódia direta, um alerta aparece no topo — é o sinal para revisar a atribuição de gestores na aba Carteiras em Custódia.',
          ],
        },
        {
          type: 'cards',
          items: [
            { title: '+ Novo Gestor (Master)', description: 'Cadastra um parceiro de gestão regional.', icon: 'users' },
            { title: '+ Novo Integrador', description: 'Vincula um novo integrador à rede.', icon: 'handshake' },
            { title: 'Apuração & Distribuição', description: 'Atalho para gerar o lote do período.', icon: 'split' },
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          title: 'Onboarding',
          text: 'O checklist de boas-vindas no topo da home acompanha o que falta configurar no seu perfil. Conclua antes de iniciar a operação do dia.',
        },
      ],
    },
    {
      id: 'leads',
      title: 'Leads recebidos (landing page)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Todos os contatos capturados pela landing page chegam aqui em tempo real. O SUPORTE faz a distribuição: cada linha recebe um parceiro responsável pelo atendimento.',
            'Enquanto houver lead sem rota (DDD sem parceiro cadastrado), um banner de pendência fica visível — resolva antes de encerrar o expediente.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Identifique o lead pendente', description: 'Status "Sem Rota" significa que o DDD ainda não tem parceiro ativo.' },
            { title: 'Selecione o parceiro no campo "Atribuir..."', description: 'O parceiro passa a receber o contato automaticamente.' },
            { title: 'Clique em Salvar', description: 'O status muda para "Atribuído" e o integrador passa a vê-lo em Meus Leads.' },
          ],
        },
        {
          type: 'defgrid',
          title: 'Status de lead',
          items: [
            { term: 'Sem Rota', definition: 'DDD sem parceiro — exige cadastro em Roteamento por DDD.' },
            { term: 'Atribuído', definition: 'Encaminhado a um integrador; aguarda atendimento.' },
            { term: 'Convertido', definition: 'Virou cliente no painel do integrador.' },
            { term: 'Descartado / Duplicado', definition: 'Fora de cogitação, com motivo registrado.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'O SUPORTE não converte nem descarta leads: essas ações pertencem ao gestor/coordenador que atende o contato. Aqui só se faz a distribuição.',
        },
      ],
    },
    {
      id: 'rotas-ddd',
      title: 'Roteamento regional por DDD',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Esta aba define, para cada DDD, qual organização parceira recebe os leads automaticamente. É a base de tudo: sem rota ativa, o lead fica "Sem Rota".',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Preencha DDD, Região e Tipo', description: 'Tipo: GESTOR, DISTRIBUIDOR ou INTEGRADOR.' },
            { title: 'Escolha a organização parceira', description: 'É para ela que os contatos daquele DDD serão direcionados.' },
            { title: 'Marque "Rota ativa" e salve', description: 'Só rotas ativas recebem leads. Não há exclusão: desative para parar de receber.' },
          ],
        },
        {
          type: 'callout',
          tone: 'trust',
          title: 'Uma rota por DDD',
          text: 'A tabela lista DDD, região, tipo, parceiro e status (Ativo/Inativo). Ao cadastrar de novo o mesmo DDD, a rota é atualizada (upsert).',
        },
      ],
    },
    {
      id: 'gestores',
      title: 'Gestores (masters)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Cadastro e edição dos parceiros de gestão regional (Gestores/Masters) e da carteira de integradores de cada um. Integradores recém-criados aparecem em "Integradores não atribuídos" até terem gestor.',
          ],
        },
        {
          type: 'checklist',
          title: 'Rotina desta aba',
          items: [
            'Cadastrar novos gestores com o botão "+ Novo Gestor".',
            'Editar dados do gestor ou de integradores da carteira.',
            'Resolver a fila de "integradores não vinculados".',
            'Usar os filtros por DDD e nome de consumidor para auditoria rápida.',
          ],
        },
        {
          type: 'paragraphs',
          items: [
            'O SUPORTE enxerga um extra: resumo por região (integradores, consumidores, licenças ligadas/desligadas, faturado) e a tabela de consumidores com sinal XEQMATE, última cobrança e GPS.',
          ],
        },
      ],
    },
    {
      id: 'custodia',
      title: 'Carteiras em custódia & transferência',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Atribui gestor titular a integradores órfãos e transfere carteiras inteiras entre gestores.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Atribuição pontual', description: 'No integrador sem gestor, escolha o Gestor titular e confirme.' },
            { title: 'Transferência em massa', description: 'Informe origem e destino (ambos gestores ativos e distintos) e confirme.' },
            { title: 'Confira o registro', description: 'A transferência entra na trilha de auditoria com antes → depois.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Transferência irreversível',
          text: 'É atômica e não pode ser desfeita: leva contratos, IDs e histórico junto. São necessários ao menos 2 gestores ativos para habilitar a seção.',
        },
      ],
    },
    {
      id: 'faturamento',
      title: 'Central de faturamento & saúde financeira',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Exige a permissão de leitura de faturamento. Quatro abas: Integradores & Saúde · Ativações (1ªs licenças) · Fechamento & Acertos · Carteira & Repasses.',
          ],
        },
        {
          type: 'table',
          caption: 'Ações principais do fechamento',
          columns: ['Ação', 'Quando usar'],
          rows: [
            ['Emitir cobrança', 'Só com status GERADO e após a data de corte.'],
            ['Quitar fechamento', 'Após confirmação do pagamento do integrador.'],
            ['Emitir complementar', 'Quando há disputas/contestações confirmadas pendentes.'],
            ['Enviar boleto de ativação', 'Para a 1ª licença do consumidor.'],
            ['Confirmar ativação', 'Após o pagamento da ativação.'],
          ],
        },
        {
          type: 'paragraphs',
          items: [
            'Filtros por período (AAAA-MM), status da cobrança, integrador, consumidor, gestor, dia de repasse e status do card. As subabas do Fechamento separam Geração & Listagens, Boletos & Quitação e Contestações & Ações (com contadores).',
          ],
        },
      ],
    },
    {
      id: 'apuracao',
      title: 'Apuração & distribuição de receitas',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Aqui nasce o repasse da rede: gera-se o lote de distribuição do período e concilia-se o pagamento contra os fechamentos. Exige permissão de gestão de distribuição.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Gerar fechamentos do período', description: 'Base: licenças já quitadas nos fechamentos.' },
            { title: '+ Gerar Lote de Apuração (AAAA-MM)', description: 'Cada linha aceita Nº de NF opcional ("NF dispensada").' },
            { title: 'Marcar como pago', description: 'Status PREVISTO → PAGO.' },
            { title: 'Conciliar', description: 'Fecha o lote com o pagamento devidamente conciliado.' },
          ],
        },
        {
          type: 'callout',
          tone: 'trust',
          title: 'Regras de ouro',
          text: 'A taxa de R$ 2,00 fica fora da base e é do SUPORTE. As participações aprovadas têm de fechar 100% da base do lote. O integrador nunca é ator da distribuição.',
        },
      ],
    },
    {
      id: 'distribuicao',
      title: 'Rastreio unificado de estoque & equipamentos',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Acompanhamento físico por número de série: entrada em lote, expedição, comodato, localização e licença. Três abas: Estoque & Rastreamento · Lotes em Aberto · Expedição & Comodato.',
          ],
        },
        {
          type: 'cards',
          items: [
            { title: '+ Novo Lote', description: 'Entrada multi-produto de equipamentos recebidos.', icon: 'package' },
            { title: 'Scanner de Entrada', description: 'Abre a conferência por QR code (o estoquista usa este fluxo).', icon: 'scan' },
            { title: 'Atualizar', description: 'Recarrega posições e status dos equipamentos.', icon: 'history' },
          ],
        },
        {
          type: 'checklist',
          title: 'Expedição & comodato',
          items: [
            'Despacho para distribuidores (com boleto de comodato) ou despacho manual.',
            'Atender ou recusar solicitações de integradores.',
            'Filtrar por status (Pendentes, Em trânsito, Entregues, Recusados, Cancelados), destino e período (7/30/90 dias).',
            'Marcar "sem NF" quando a nota não se aplicar ao envio.',
          ],
        },
      ],
    },
    {
      id: 'configuracoes',
      title: 'Configurações do SUPORTE',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Acesso exclusivo do SUPORTE. Subabas: Produtos & Serviços · Empresas Fornecedoras · Inadimplência · Prazos do fechamento.',
          ],
        },
        {
          type: 'defgrid',
          items: [
            { term: 'Produtos & Serviços', definition: '+ Novo Produto/Serviço, editar itens, + Novo Preço de Licença e + Novo Repasse Fixo (com aprovação inline de vigência).' },
            { term: 'Empresas Fornecedoras', definition: 'Criar/editar Fornecedores e adicionar produtos a cado Fornecedor.' },
            { term: 'Inadimplência', definition: 'Política de inadimplência aplicada aos fechamentos.' },
            { term: 'Prazos do fechamento', definition: 'Datas de corte e prazos — "Salvar nova vigência" cria a regra vigente.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'Mudanças de preço, repasse e prazo afetam cobranças futuras. Confira a vigência antes de salvar.',
        },
      ],
    },
    {
      id: 'compliance',
      title: 'Compliance, termos & proteção de menores',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Versionamento de contratos/termos e gestão de vínculos de menores com responsáveis legais (dados do responsável criptografados em repouso).',
          ],
        },
        {
          type: 'defgrid',
          title: 'Tipos de documento',
          items: [
            { term: 'Termos de Uso', definition: 'Condições gerais da plataforma.' },
            { term: 'Política de Privacidade LGPD', definition: 'Tratamento de dados.' },
            { term: 'Contrato Gestor / Integrador / Consumidor', definition: 'Contratos por papel da rede.' },
            { term: 'Autorização de Responsável Legal', definition: 'Vínculo de menor com responsável.' },
          ],
        },
        {
          type: 'checklist',
          title: 'Fluxo de publicação',
          items: [
            'Publicar nova versão do documento.',
            'Acompanhar o status: Rascunho Interno → Pendente Validação Jurídica (D-30) → Vigente Imediato.',
            'Registrar vínculos de responsáveis legais (só o SUPORTE vê esta seção).',
            'Conferir o relatório "Aceites de gestores e integradores".',
          ],
        },
      ],
    },
    {
      id: 'integracoes',
      title: 'Fila de integrações externas (outbox)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Somente leitura: eventos transacionais enviados a sistemas externos (CRM Omni, Martes, MKT, Lux e XEQMATE), com data/hora, tipo de evento, sistema alvo, status e nº de tentativas.',
            'A XEQMATE está com simulador ativo; os demais sistemas estão pendentes de definição de contratos, endpoints e credenciais pelo SUPORTE.',
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          text: 'Use o nº de tentativas e o status para diagnosticar falhas de despacho antes de acionar o time técnico.',
        },
      ],
    },
    {
      id: 'simulador',
      title: 'Conector lógico & simulador XEQMATE',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Controla o envio de sinais às contas de clientes e simula cenários de sinal/licença da XEQMATE. O SUPORTE vê duas abas: Receptor & Controle XEQMATE e Sandbox de Cenários; o GESTOR vê apenas o sandbox.',
          ],
        },
        {
          type: 'defgrid',
          title: 'Receptor & controle',
          items: [
            { term: 'Liberar Sinal', definition: 'Libera o sinal da conta de cliente.' },
            { term: 'Simular Corte', definition: 'Simula o corte de sinal da conta.' },
            { term: 'Feed de sinais', definition: 'Histórico dos sinais transmitidos (assinados, gravados no outbox).' },
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Escolha a série (S/N) e o cenário (1–9)', description: 'De tudo em dia a S/N inexistente, passando por comodato vencido e inadimplência.' },
            { title: 'Informe a origem do hardware', description: 'Comodato Khroma, equipamento próprio ou terceiro.' },
            { title: 'Transmitir Pulso & Simular XEQMATE', description: 'Grava o sinal assinado no outbox e devolve a resposta do conector.' },
          ],
        },
        {
          type: 'callout',
          tone: 'trust',
          text: 'A XEQMATE só exibe imagem com licença + comodato autorizados. O endpoint de verificação (GET /api/v1/entitlements/verify) tem TTL — sinais antigos expiram.',
        },
      ],
    },
    {
      id: 'auditoria',
      title: 'Trilha de auditoria global',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Histórico imutável (append-only) de operações críticas: governança, segurança e LGPD. Cada linha traz data/hora em UTC, ação, entidade, correlation ID e o detalhe "antes → depois".',
            'Sem filtros nem botões: o escopo dos logs vem da sessão. Estado vazio significa que ainda não houve operações críticas registradas.',
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          title: 'Para que serve',
          text: 'Investigar "o que mudou, quando e por quem". Transferências de carteira, publicações de versão e quitações aparecem aqui.',
        },
      ],
    },
  ],
};
