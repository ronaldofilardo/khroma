import type { AcademySection } from '../types';

export const INTEGRADOR_CLIENTES_SECTIONS: readonly AcademySection[] = [
  {
    id: 'consumidores',
    title: 'Clientes: cadastro, edição e vínculo de equipamentos',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Em "Clientes" (/painel/consumidores), clique em "+ Novo Cliente" para cadastrar CPF/CNPJ, endereço e contato.',
          'Errou algum dado? Abra o cliente, clique em "Editar dados" e depois em "Salvar alterações".',
          'O dia de vencimento e o prazo do contrato ficam no painel comercial, fora dessa edição.',
        ],
      },
      {
        type: 'callout',
        tone: 'trust',
        title: 'Equipamento chegou? Procure o aviso azul no cliente',
        text: 'Quando uma caixa recebida é daquele cliente, aparece o aviso "Equipamentos recebidos para este cliente aguardando vínculo". Clique em "Vincular agora ↓" ou "Atribuir S/N ao ativo". Se for kit, o aviso já mostra "+N câmera(s)".',
      },
      {
        type: 'defgrid',
        title: 'Abas para adicionar equipamentos e serviços',
        items: [
          { term: 'Kit persistente', definition: 'Monta ou completa o kit de equipamentos do cliente.' },
          { term: 'Catálogo Homologado', definition: 'Escolhe equipamento oficial Khroma com S/N (número de série na etiqueta).' },
          { term: '+ Adicionar Serviços', definition: 'Adiciona serviços extras nas câmeras ou na conta do cliente.' },
          { term: '+ Novo Equipamento Não Khroma', definition: 'Cadastra aparelho próprio do cliente, sem cobrança de licença de hardware.' },
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Escolha o aparelho e confira os serviços',
            description: 'Serviços extras (como monitoramento e IA) só entram em câmeras. Totem e painel não recebem serviço extra.',
            hint: 'Se o totem tiver câmera embutida, a câmera entra como item próprio do kit.',
          },
          {
            title: 'Entenda as licenças da conta',
            description: 'A "Licença de Uso CRM / App Khroma" (KMC-0101) entra uma vez por cliente. A "Personalização de APP" (KMS-0101) é opcional e vale uma vez na conta inteira.',
          },
          {
            title: 'Peça a 1ª licença em 1 clique',
            description: 'Se quiser adiantar, marque "Já solicitar 1ª licença ao vincular" antes de salvar. No boleto da 1ª licença, você pode clicar em "Gerar Boleto via Asaas" / "Abrir Boleto Asaas" ou informar pagamento.',
          },
          {
            title: 'Clique em "+ Vincular à Conta"',
            description: 'O aparelho passa a aparecer na ficha do cliente. A liberação do sinal exige pagamento confirmado e check-in de GPS válido.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Atenção à trava comercial',
        text: 'Você só pode mudar o prazo do contrato antes de pedir equipamento ou gerar o 1º boleto. Depois disso, o prazo trava para proteger a cobrança.',
      },
      {
        type: 'table',
        caption: 'O que significa cada etiqueta na tela do cliente',
        columns: ['Etiqueta na tela', 'O que significa', 'O que você faz'],
        rows: [
          ['AGUARDANDO S/N', 'Falta informar o número de série da etiqueta.', 'Informe ou atribua o S/N do aparelho.'],
          ['AGUARDANDO PAGAMENTO', 'O 1º boleto ainda não foi confirmado.', 'Use "Gerar Boleto via Asaas" / "Abrir Boleto Asaas", pague e informe o pagamento.'],
          ['AGUARDANDO LOCALIZAÇÃO', 'Boleto pago, mas falta o check-in no local.', 'Faça o registro de GPS no cliente.'],
          ['INSTALADO (aguardando ativação)', 'Aparelho vinculado, sem licença ativa ainda.', 'Solicite a ativação da 1ª licença.'],
          ['ATIVO (Comodato) / EQUIPAMENTO ATIVO', 'Equipamento em uso regular.', 'Nenhuma ação pendente.'],
          ['EQUIPAMENTO PRÓPRIO', 'Aparelho de terceiro, sem licença de hardware.', 'Apenas acompanhe os serviços ligados.'],
          ['LICENÇA ATIVA', 'Licença liberada e funcionando.', 'Acompanhe no fechamento mensal.'],
          ['LICENÇA BLOQUEADA', 'Licença parada por pendência ou bloqueio.', 'Confira pagamentos ou fale com o suporte.'],
          ['DESLIGADO (não cobrado)', 'Item desligado. Não entra na fatura.', 'Ligue novamente só quando for usar.'],
          ['DESATIVADO', 'Item desativado: sinal permanece bloqueado (fail-closed) mesmo em nova verificação.', 'Solicite nova ativação apenas se for religar o serviço.'],
        ],
      },
    ],
  },
];
