/* eslint-disable max-lines -- ste-exception R-03: conteúdo textual declarativo do manual */
import type { AcademyPage } from '../types';

export const GESTOR_PAGE: AcademyPage = {
  slug: 'gestor',
  kind: 'profile',
  title: 'Manual do Gestor Regional',
  description: 'Carteira regional, leads, extrato de repasse, integradores, contestações, equipe e distribuição.',
  icon: 'briefcase',
  pills: ['GESTOR', 'Carteira regional', 'Rede comercial'],
  summary:
    'O Gestor Regional administra uma região: acompanha leads, vincula integradores, vê o extrato financeiro da carteira, resolve contestações de fechamento, cuida da equipe interna e — se sua organização for distribuidora — gere o estoque de hardware.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral — minha carteira regional (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'A home do GESTOR resume sua carteira: nº de integradores, como eles recebem (via Asaas ou cobrança própria), tamanho da equipe e tabela dos integradores da região.',
            'Os atalhos rápidos abrem direto as ações mais comuns: "+ Novo Integrador" e "+ Novo Coordenador".',
          ],
        },
        {
          type: 'checklist',
          title: 'Ao iniciar o dia',
          items: [
            'Confira os KPIs da carteira (integradores ativos, pagamentos, equipe).',
            'Resolva pendências do checklist de onboarding, se houver.',
            'Verifique novos leads em "Leads da Região".',
          ],
        },
      ],
    },
    {
      id: 'meus-leads',
      title: 'Leads da região (meus leads)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Contatos capturados na sua região. O gestor é quem distribui o trabalho entre os integradores da carteira.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Vincule o lead a um integrador', description: 'Use o select "Vincular/Alterar" na coluna Integrador / Ações.' },
            { title: 'Atenda e converta', description: 'Com status ASSIGNED, aparecem "✓ Converter em Cliente" e "Descartar".' },
            { title: 'Acompanhe o status', description: 'Sem Rota → Atribuído → Convertido/Descartado.' },
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          text: 'O coordenador da região vê a mesma lista e pode converter ou descartar leads já atribuídos, mas não troca o integrador responsável.',
        },
      ],
    },
    {
      id: 'extrato',
      title: 'Extrato financeiro 360 & repasse',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Visão financeira da região. Exige a permissão de leitura de distribuição — sem ela, você é redirecionado para a home.',
          ],
        },
        {
          type: 'defgrid',
          items: [
            { term: 'Gestão Financeira 360', definition: 'Total faturado na região, recebido e inadimplência regional.' },
            { term: 'Desempenho por integrador', definition: 'Faturado, recebido, vencido e faturas vencidas por parceiro.' },
            { term: 'Repasses da distribuição Khroma', definition: 'Comissões apuradas pelo SUPORTE: previsto, pago, conciliado e total da carteira, com linha a linha (período, produto, % de participação, base e valor).' },
          ],
        },
        {
          type: 'callout',
          tone: 'trust',
          text: 'Repasses são apurados pelo SUPORTE no período — aqui você acompanha, não edita. Divergência? Use a contestação de fechamento.',
        },
      ],
    },
    {
      id: 'integradores',
      title: 'Integradores & clientes da rede',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Hierarquia completa da rede: gestores, integradores e carteira de consumidores (esta última, se você tiver a permissão de leitura de contas).',
          ],
        },
        {
          type: 'checklist',
          title: 'Ações disponíveis',
          items: [
            '"+ Novo Integrador" — cadastra parceiro na sua região.',
            '"Editar Integrador" — dados e configurações.',
            'Botão de status — ativar/suspender o integrador.',
            'Busca por "integrador, cliente final ou número de série" + filtro por status (Ativo, Suspenso, Afastado, Custódia).',
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'O botão de custódia (IntegratorCustodyDialog) é exclusivo do SUPORTE. Se um integrador está em custódia, o cartão exibe o status correspondente.',
        },
      ],
    },
    {
      id: 'contestacoes',
      title: 'Contestações de fechamento',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Disputas sobre valores do fechamento mensal. Acesso: GESTOR e SUPORTE. Abas: Abertas (padrão) e Resolvidas (somente leitura).',
            'Cada grupo de contestações mostra o total congelado/retido e um badge de SLA por item.',
          ],
        },
        {
          type: 'table',
          caption: 'SLA e ações',
          columns: ['Situação', 'O que fazer'],
          rows: [
            ['Dentro do prazo', 'Avalie e resolva normalmente.'],
            ['SLA < 48h', 'Priorize: o corte/vencimento está próximo.'],
            ['SLA estourado', 'Escalonada ao SUPORTE — acompanhe a resolução.'],
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Confirmar', description: 'Mantém a linha na cobrança do integrador.' },
            { title: 'Cancelar', description: 'Remove do boleto e reduz a base de repasse de Gestor/Fornecedor/SUPORTE. Exige observação com mín. 5 caracteres.' },
            { title: 'Lote (2+ contestações)', description: '"Confirmar todas na cobrança" ou "Cancelar todas" resolvem o grupo de uma vez.' },
          ],
        },
      ],
    },
    {
      id: 'equipe',
      title: 'Equipe interna — coordenadores',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'No GESTOR, esta aba lista os Coordenadores da Equipe (nome, e-mail e papel) e permite cadastrar novos.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Clique em "+ Novo Coordenador"', description: 'Preencha nome completo, e-mail e senha inicial (mín. 8 caracteres).' },
            { title: 'Confirme com "Cadastrar Coordenador"', description: 'O coordenador recebe acesso e aparece na lista.' },
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          text: 'Coordenadores fazem triagem de leads da região. Eles não gerenciam financeiro nem estoque.',
        },
      ],
    },
    {
      id: 'distribuicao',
      title: 'Estoque de distribuição (organizações distribuidoras)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Visível apenas se sua organização for distribuidora autorizada. É o centro de comando do hardware da região, com abas: Estoque & Rastreamento · Pedidos de Integradores · Meus Pedidos ao Suporte.',
          ],
        },
        {
          type: 'checklist',
          title: 'Filtros por bucket',
          items: [
            'Em trânsito — equipamentos a caminho.',
            'Estoque — em mãos do distribuidor.',
            'Campo — já com integradores.',
            'Solicitações — pedidos aguardando atendimento.',
            'Busca por código do pedido (requestCode).',
          ],
        },
        {
          type: 'cards',
          items: [
            { title: 'Escalonar ao SUPORTE', description: 'Envia o pedido para a fila global de atendimento.', icon: 'arrow-right' },
            { title: 'Atender / baixar pedido', description: 'Confirma a movimentação do hardware.', icon: 'check' },
            { title: 'Devolver', description: 'Regresso de equipamento para o estoque.', icon: 'arrow-left' },
          ],
        },
      ],
    },
    {
      id: 'rotas-complementares',
      title: 'Rotas complementares',
      blocks: [
        {
          type: 'paragraphs',
          items: ['Telas acessíveis pelo seu perfil, mesmo sem item fixo no menu lateral:'],
        },
        {
          type: 'cards',
          items: [
            { title: 'Gestores (Masters)', description: 'Hierarquia da rede e integradores não vinculados.', href: '/painel/gestores', icon: 'users' },
            { title: 'Simulador de Sinal KHROMA', description: 'Simulação de cenários de sinal (visão do GESTOR).', href: '/painel/simulador', icon: 'calculator' },
            { title: 'Equipe', description: 'Coordenadores da sua carteira.', href: '/painel/equipe', icon: 'briefcase' },
          ],
        },
      ],
    },
  ],
};
