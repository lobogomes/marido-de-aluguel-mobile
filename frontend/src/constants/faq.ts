/** Perguntas frequentes da Central de ajuda. Refletem as regras do app (pagar depois, split, avaliação). */
export const FAQ: { question: string; answer: string }[] = [
  {
    question: 'Como funciona um agendamento?',
    answer:
      'Você escolhe o profissional, o serviço, a data e o endereço. O profissional recebe o pedido e confirma. ' +
      'Você acompanha tudo em Agendamentos: aguardando confirmação, confirmado, em andamento e concluído.',
  },
  {
    question: 'Quando eu pago?',
    answer:
      'Só depois que o serviço for concluído. O profissional informa o valor final e você paga pelo app, ' +
      'com Pix ou cartão (pelo Mercado Pago).',
  },
  {
    question: 'O pagamento é seguro?',
    answer:
      'Sim. O pagamento é processado pelo Mercado Pago e o valor cai direto na conta do profissional. ' +
      'O app não guarda os dados do seu cartão.',
  },
  {
    question: 'Posso cancelar um agendamento?',
    answer:
      'Pode, enquanto ele estiver aguardando confirmação ou confirmado. Depois que o serviço começa, ' +
      'fale com o profissional ou com o suporte.',
  },
  {
    question: 'Como avalio o profissional?',
    answer: 'Depois de pagar, toque em "Avaliar" no agendamento. Dê uma nota de 1 a 5 e, se quiser, deixe um comentário.',
  },
  {
    question: 'Sou profissional. Como começo a receber pedidos?',
    answer:
      'Complete seu perfil, cadastre seus serviços e conecte sua conta do Mercado Pago em Serviços → Recebimentos. ' +
      'Só depois de conectar você aparece na busca dos clientes.',
  },
  {
    question: 'Como excluo minha conta?',
    answer:
      'Em Perfil → Senha e conta. Seus dados pessoais são apagados; o histórico de serviços fica sem os seus dados. ' +
      'Não é possível excluir com agendamentos em aberto ou serviços sem pagar.',
  },
];
