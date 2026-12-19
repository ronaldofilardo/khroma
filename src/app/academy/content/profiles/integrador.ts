/* eslint-disable max-lines -- ste-exception R-03: conteúdo textual declarativo do manual */
import type { AcademyPage } from '../types';

export const INTEGRADOR_PAGE: AcademyPage = {
  slug: 'integrador',
  kind: 'profile',
  title: 'Manual do Integrador',
  description: 'Operação completa do parceiro: leads, clientes, equipamentos, financeiro e equipe técnica.',
  icon: 'handshake',
  pills: ['INTEGRADOR', 'Operação completa', 'Clientes + Financeiro'],
  summary:
    'O Integrador é o dono da operação com clientes finais: recebe leads, cadastra clientes, solicita e instala equipamentos, acompanha o faturamento e gerencia a equipe técnica.',
  sections: [
    {
      id: 'visao-geral',
      title: 'Visão geral — resumo da sua operação (/painel)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'KPIs do seu negócio: clientes ativos, ativos vinculados, custo Khroma mensal e faturamento ativo. Botões de atalho: "Abrir clientes", "Meus leads (n)" e os atalhos "+ Novo Cliente" e "+ Cadastrar Funcionário".',
          ],
        },
        {
          type: 'checklist',
          title: 'Rotina sugerida',
          items: [
            'Conferir novos leads em Meus Leads e atender.',
            'Acompanhar pedidos de equipamento em aberto.',
            'Revisar o financeiro: pagamentos informados e fechamento do mês.',
            'Verificar clientes com ativo aguardando ativação.',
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
          items: [
            'Contatos atribuídos à sua operação, na tabela Data, Nome, Contato, DDD, Origem, Status e Ações.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Atenda o contato', description: 'Leads com status ASSIGNED estão sob sua responsabilidade.' },
            { title: 'Converta em cliente', description: '"✓ Converter em Cliente" cria a conta e libera o cadastro de ativos.' },
            { title: 'Descarte se não houver interesse', description: 'O motivo fica registrado.' },
          ],
        },
      ],
    },
    {
      id: 'equipamentos',
      title: 'Meus equipamentos & pedidos',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Visão unificada por número de série: pedidos em aberto, cargas em trânsito, estoque em mãos, instalação, parcelas do comodato e licença. Badge de referência: "Estoque Regional Consignado".',
          ],
        },
        {
          type: 'checklist',
          title: 'KPIs clicáveis (filtros do ciclo de vida)',
          items: [
            'Total de Séries · Em Trânsito · Em Mãos · Ativos no Cliente.',
            'Instalado (s/ Licença) · Comodato Pendente · RMA · Baixados.',
            'Compatível com as abas ?tab=transito | estoque | instalados | solicitacoes.',
          ],
        },
        {
          type: 'cards',
          items: [
            { title: '+ Solicitar Equipamentos / Kit', description: 'Modal com destinatário, produto, quantidade e notas.', icon: 'package' },
            { title: 'Confirmar Recebimentos', description: 'Drawer com as cargas pendentes de confirmação.', icon: 'check' },
            { title: 'Atualizar', description: 'Recarrega status de pedidos e séries.', icon: 'history' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'Use a busca por número de série e os filtros por etapa, kit, comodato, licença e produto para achar qualquer equipamento rápido.',
        },
      ],
    },
    {
      id: 'consumidores',
      title: 'Clientes (lista e detalhe)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'A lista mostra suas contas com resumo e botões "+ Novo Cliente" (CPF/CNPJ, tipo, contato) e "Solicitar Equipamentos". No detalhe de cada cliente você monta a oferta: ativos, serviços e condição comercial.',
          ],
        },
        {
          type: 'defgrid',
          title: 'Composer de vínculo (abas)',
          items: [
            { term: 'Kit persistente', definition: 'Kit padrão do cliente — solicitar equipamentos ou remessa (1 unidade).' },
            { term: 'Catálogo Homologado', definition: 'Itens homologados disponíveis para o cliente.' },
            { term: '+ Adicionar Serviços', definition: 'Serviços avulsos na conta.' },
            { term: '+ Novo Equipamento Não Khroma', definition: 'Equipamento de terceiro, sem cobrança de licença.' },
          ],
        },
        {
          type: 'table',
          caption: 'Status de cada ativo',
          columns: ['Status', 'Significado na cobrança'],
          rows: [
            ['AGUARDANDO S/N', 'Aguardando número de série.'],
            ['AGUARDANDO PAGAMENTO', '1º boleto não confirmado.'],
            ['INSTALADO', 'Instalado, aguardando ativação.'],
            ['EQUIPAMENTO PRÓPRIO', 'Sem cobrança de licença.'],
            ['DESLIGADO', 'Não é cobrado.'],
            ['LICENÇA ATIVA / BLOQUEADA / DESATIVADA', 'Situação da licença em vigor.'],
          ],
        },
        {
          type: 'callout',
          tone: 'accent',
          title: 'Regra de ouro',
          text: '"O que está ligado entra no faturamento; desligado não é cobrado." Ativação em lote exige dupla confirmação do 1º boleto. O dia de vencimento é livre (DueDay, D-25).',
        },
      ],
    },
    {
      id: 'financeiro',
      title: 'Financeiro',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Separa o que você paga à Khroma do que você cobra dos seus clientes. Abas: "A Pagar à Khroma (Suporte)" (comodato, fechamento/relatórios e ativações) e "Cobranças aos Meus Clientes".',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Informe pagamento', description: 'Relata o pagamento da 1ª licença/ativação ao SUPORTE.' },
            { title: 'Registre pagamento', description: 'Apenas para canal próprio (OWN) e com a permissão de quitação.' },
            { title: 'Conteste o fechamento', description: 'Quando um valor estiver errado: a contestação congela a linha e entra na aba do gestor.' },
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Acessos com restrição',
          text: 'Um banner indica se há "Pendência no fechamento" (bloqueia ações) ou "Acesso com restrição". Status do fechamento: GERADO → AGUARDANDO_RESOLUÇÃO → AGUARDANDO_PAGAMENTO → QUITADO (ou VENCIDO).',
        },
      ],
    },
    {
      id: 'equipe',
      title: 'Equipe técnica (funcionários)',
      blocks: [
        {
          type: 'paragraphs',
          items: ['Lista os funcionários técnicos da sua operação e permite cadastrar novos.'],
        },
        {
          type: 'steps',
          items: [
            { title: '"+ Novo Funcionário Técnico"', description: 'Nome completo, e-mail e senha inicial (mín. 8 caracteres).' },
            { title: '"Cadastrar Funcionário"', description: 'O funcionário passa a ver o painel técnico (resumo, clientes e financeiro).' },
          ],
        },
      ],
    },
    {
      id: 'rotas-complementares',
      title: 'Rotas complementares',
      blocks: [
        {
          type: 'cards',
          items: [
            { title: 'Meus leads', description: 'Fila de contatos da sua operação.', href: '/painel/meus-leads', icon: 'inbox' },
            { title: 'Clientes', description: 'Lista de contas com ativos e serviços.', href: '/painel/consumidores', icon: 'users' },
            { title: 'Gestores (Masters)', description: 'Hierarquia da rede em que você está inserido.', href: '/painel/gestores', icon: 'briefcase' },
          ],
        },
      ],
    },
  ],
};
