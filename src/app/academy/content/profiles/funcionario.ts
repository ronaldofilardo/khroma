import type { AcademyPage } from '../types';

export const FUNCIONARIO_PAGE: AcademyPage = {
  slug: 'funcionario',
  kind: 'profile',
  title: 'Manual do Funcionário',
  description: 'Painel técnico: clientes da carteira, status dos ativos e consulta financeira.',
  icon: 'clipboard',
  pills: ['FUNCIONARIO', 'Operação técnica', 'Sem ações de gestão'],
  summary:
    'O Funcionário apoia a operação do integrador: consulta clientes e ativos, acompanha o status de cada equipamento e vê o financeiro em modo leitura. Não cadastra clientes nem movimenta dinheiro.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral — painel técnico (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'KPIs operacionais: clientes na carteira, ativos ligados e aguardando ativação. Botões: "Consultar clientes" e "Financeiro".',
            'Diferente do integrador, não há valores financeiros, margem nem atalhos de criação — o foco é o dia a dia técnico.',
          ],
        },
      ],
    },
    {
      id: 'consumidores',
      title: 'Clientes',
      blocks: [
        {
          type: 'paragraphs',
          items: ['Consulta das contas da carteira com detalhe de ativos e serviços: status de cada equipamento, licença e situação de ativação.'],
        },
        {
          type: 'callout',
          tone: 'accent',
          title: 'Leitura, não gestão',
          text: 'Os botões de criação de cliente, vínculo de equipamento, ativação e informe de pagamento são exclusivos do INTEGRADOR. Aqui você acompanha para atender melhor.',
        },
        {
          type: 'defgrid',
          title: 'O que observar no detalhe',
          items: [
            { term: 'Ativos ligados', definition: 'Equipamentos em operação — entram no faturamento.' },
            { term: 'Aguardando ativação', definition: 'Instalado, mas sem licença ativa: cobrança pendente.' },
            { term: 'DESLIGADO', definition: 'Não é cobrado — confirme com o integrador antes de religar.' },
          ],
        },
      ],
    },
    {
      id: 'meus-leads',
      title: 'Meus leads',
      blocks: [
        {
          type: 'paragraphs',
          items: ['Contatos atribuídos à operação, na tabela Data, Nome, Contato, DDD, Origem, Status e Ações.'],
        },
        {
          type: 'steps',
          items: [
            { title: 'Atenda o contato', description: 'Leads com status ASSIGNED podem ser atendidos pela equipe.' },
            { title: 'Converta em cliente', description: '"✓ Converter em Cliente" para quem já está apto a virar conta.' },
            { title: 'Descarte', description: 'Registre o motivo quando não houver interesse.' },
          ],
        },
      ],
    },
    {
      id: 'financeiro',
      title: 'Financeiro (somente leitura)',
      blocks: [
        {
          type: 'paragraphs',
          items: ['Mesmas abas do integrador — "A Pagar à Khroma (Suporte)" e "Cobranças aos Meus Clientes" —, porém sem botões de ação: informar/ registrar pagamento e cancelamento são do integrador.'],
        },
        {
          type: 'callout',
          tone: 'trust',
          text: 'Serve para tirar dúvidas do cliente na hora: o que está vencido, o que foi quitado e qual o próximo fechamento.',
        },
      ],
    },
    {
      id: 'equipe',
      title: 'Equipe',
      blocks: [
        {
          type: 'paragraphs',
          items: ['Lista os membros da equipe técnica (nome, e-mail, papel). Somente leitura: quem cadastra novos funcionários é o integrador responsável.'],
        },
      ],
    },
  ],
};
