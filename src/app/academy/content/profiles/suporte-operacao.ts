import type { AcademySection } from '../types';

export const SUPORTE_OPERACAO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'visao-geral',
    title: 'Visão geral & indicadores globais (/painel)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A home mostra gestores, integradores, distribuidores, carteiras em custódia direta e como cada integrador cobra (Asaas ou cobrança própria).',
          'O guia de primeiros passos do SUPORTE é opcional e começa recolhido. O sino no topo abre a Central de Notificações (/painel/notificacoes) com Pendências, Avisos e o botão "Atualizar".',
        ],
      },
      {
        type: 'cards',
        items: [
          { title: '+ Novo Gestor (Master)', description: 'Cadastra um parceiro de gestão regional.', icon: 'users' },
          { title: '+ Novo Integrador', description: 'Vincula um novo integrador à rede.', icon: 'handshake' },
          { title: 'Apuração & Distribuição', description: 'Atalho para gerar o lote mensal.', icon: 'split' },
        ],
      },
    ],
  },
  {
    id: 'leads',
    title: 'Leads recebidos (/painel/leads)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Leads sem rota ficam em destaque no topo até terem parceiro. Selecione o parceiro em "Atribuir..." e clique em Salvar para mudar o status para Atribuído.',
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        text: 'O SUPORTE faz apenas a distribuição por DDD ou manual. Conversão e descarte ficam com o gestor ou integrador que atende o contato.',
      },
    ],
  },
  {
    id: 'rotas-ddd',
    title: 'Roteamento regional por DDD (/painel/rotas-ddd)',
    blocks: [
      {
        type: 'steps',
        items: [
          { title: 'Preencha DDD, Região e Tipo', description: 'Tipo: GESTOR, DISTRIBUIDOR ou INTEGRADOR.' },
          { title: 'Escolha a organização parceira', description: 'Ela receberá os leads daquele DDD.' },
          { title: 'Marque "Rota ativa" e salve', description: 'Cadastrar de novo o mesmo DDD atualiza a rota existente.' },
        ],
      },
    ],
  },
  {
    id: 'gestores',
    title: 'Gestores (masters) (/painel/gestores)',
    blocks: [
      {
        type: 'checklist',
        title: 'Rotina desta aba',
        items: [
          'Cadastrar e editar gestores e integradores da carteira.',
          'Resolver a fila de integradores não atribuídos.',
          'Consultar o resumo por região e a tabela de clientes com sinal XEQMATE e GPS.',
        ],
      },
    ],
  },
  {
    id: 'custodia',
    title: 'Carteiras em custódia (/painel/custodia)',
    blocks: [
      {
        type: 'steps',
        items: [
          { title: 'Atribuição pontual', description: 'No integrador sem gestor, escolha o gestor titular e confirme.' },
          { title: 'Transferência em massa', description: 'Informe origem e destino (gestores ativos distintos) e confirme.' },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Transferência irreversível',
        text: 'A transferência é atômica e não pode ser desfeita. Tudo fica registrado na trilha de auditoria com antes → depois.',
      },
    ],
  },
];
