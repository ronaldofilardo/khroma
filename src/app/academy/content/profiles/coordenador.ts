import type { AcademyPage } from '../types';

export const COORDENADOR_PAGE: AcademyPage = {
  slug: 'coordenador',
  kind: 'profile',
  title: 'Manual do Coordenador',
  description: 'Triagem de leads da região, conversão em cliente e visão da equipe da carteira.',
  icon: 'users',
  pills: ['COORDENADOR', 'Triagem de leads', 'Somente leitura na equipe'],
  summary:
    'O Coordenador cuida da ponta operacional da carteira: acompanha os leads regionais, atende e converte em cliente, e consulta a equipe — sem acesso a financeiro, estoque ou configurações.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral — triagem de leads regionais (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'A home do COORDENADOR é um painel de triagem: cards de Leads na região, Em aberto e Convertidos, com o botão "Abrir leads da região" que leva direto à lista.',
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          text: 'Sem valor financeiro, sem estoque, sem configurações: o seu papel é transformar contato em cliente, rápido.',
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
            'Os mesmos leads da região, com a tabela Data, Nome, Contato, DDD, Origem, Status e Ações.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Atenda o cliente', description: 'Contatos com status ASSIGNED já estão com responsável definido.' },
            { title: 'Converta em cliente', description: 'O botão "✓ Converter em Cliente" abre o modal de conversão.' },
            { title: 'Descarte quando não houver interesse', description: 'O motivo fica registrado no histórico do lead.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'Vincular ou trocar o integrador responsável é ação do GESTOR. Se o lead está com o integrador errado, acione o gestor da região.',
        },
      ],
    },
    {
      id: 'equipe',
      title: 'Equipe da carteira',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Lista os membros da equipe interna (nome, e-mail, papel) da carteira. Aqui o COORDENADOR tem somente leitura — sem formulário de criação.',
            'Precisa cadastrar um novo técnico? O integrador responsável faz isso na mesma aba, com o botão "+ Novo Funcionário Técnico".',
          ],
        },
      ],
    },
    {
      id: 'limites',
      title: 'O que este perfil não acessa',
      blocks: [
        {
          type: 'defgrid',
          items: [
            { term: 'Financeiro', definition: 'Extrato, faturamento e apuração ficam com GESTOR/SUPORTE.' },
            { term: 'Estoque', definition: 'Distribuição e pedidos de equipamento não aparecem no seu menu.' },
            { term: 'Configurações', definition: 'Produtos, preços e prazos são exclusivos do SUPORTE.' },
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          text: 'Desbloqueios de acesso são feitos pelo SUPORTE. Em caso de dúvida, consulte o glossário ou fale com o atendimento.',
        },
      ],
    },
  ],
};
