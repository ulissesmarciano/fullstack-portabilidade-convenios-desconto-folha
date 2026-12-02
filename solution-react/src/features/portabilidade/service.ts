export { central } from "./http-service";
export const elegivel = (parcela: Parcela) => parcela.status === "ABERTA";
export const totalParcelas = (parcelas: Parcela[], ids: string[]) =>
  parcelas.filter((p) => ids.includes(p.parcelaId) && elegivel(p)).reduce((s, p) => s + p.valor, 0);
export const dinheiro = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
export const data = (valor: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(`${valor}T12:00:00Z`));

//importado

export type Parcela = {
  parcelaId: string;
  convenioId: string;
  valor: number;
  dataDesconto: string;
  status: "ABERTA" | "PORTADA";
};
export type Destino = {
  banco: string;
  agencia: string;
  conta: string;
  tipo: "CORRENTE" | "POUPANCA";
};
export type Solicitacao = {
  beneficiarioId: string;
  parcelaIds: string[];
  contaDestino: Destino;
  chaveIdempotencia: string;
};
export type Resultado =
  | { status: "PENDENTE"; retryAfter: number }
  | { status: "CONFIRMADA" | "REJEITADA" | "ERRO"; motivoRejeicao: string | null };
export const contaDestinoParaTexto = (conta: Destino) =>
  `${conta.banco}/${conta.agencia}/${conta.conta} (${conta.tipo})`;
export class ErroIntegracao extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ErroIntegracao";
  }
}
export interface CentralService {
  autorizar(beneficiarioId: string, convenioId: string): Promise<{ autorizacaoId: string }>;
  agenda(beneficiarioId: string): Promise<Parcela[]>;
  criar(solicitacao: Solicitacao): Promise<{ protocolo: string }>;
  consultar(protocolo: string): Promise<Resultado>;
}
