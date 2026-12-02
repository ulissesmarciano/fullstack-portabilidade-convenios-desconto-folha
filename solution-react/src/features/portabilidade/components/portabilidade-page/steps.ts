import { CalendarDays, CircleCheck, ShieldCheck, Wallet } from "lucide-react";

export const steps = [
  {
    title: "Autorização",
    description: "Identifique o beneficiário e registre o consentimento.",
    icon: ShieldCheck,
    asideTitle: "Tudo começa com a autorização",
    asideDescription:
      "O beneficiário mantém o controle sobre suas parcelas em cada etapa da portabilidade.",
  },
  {
    title: "Parcelas",
    description: "Selecione as parcelas que deseja transferir.",
    icon: CalendarDays,
    asideTitle: "Sua agenda, sua escolha",
    asideDescription:
      "Somente parcelas com status aberta podem ser selecionadas para esta operação.",
  },
  {
    title: "Conta de destino",
    description: "Informe os dados da conta que receberá as parcelas.",
    icon: Wallet,
    asideTitle: "Destino dos recebimentos",
    asideDescription: "Confira os dados bancários antes de confirmar a operação.",
  },
  {
    title: "Acompanhamento",
    description: "Confira o retorno da sua solicitação.",
    icon: CircleCheck,
    asideTitle: "Solicitação registrada",
    asideDescription: "A Central pode confirmar ou rejeitar a operação após a análise.",
  },
] as const;

export type StepIndex = 0 | 1 | 2 | 3;
