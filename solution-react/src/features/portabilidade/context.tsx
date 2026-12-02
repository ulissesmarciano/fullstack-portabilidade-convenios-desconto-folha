import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { central, type Resultado } from "./service";
export type Operacao = {
  protocolo: string;
  beneficiarioId: string;
  valor: number;
  quantidade: number;
  criadaEm: string;
  resultado: Resultado;
  erro?: string;
};
const Context = createContext<{
  operacoes: Operacao[];
  adicionar: (op: Operacao) => void;
  atualizar: (id: string) => Promise<void>;
} | null>(null);
export function OperacoesProvider({ children }: { children: ReactNode }) {
  const [operacoes, setOperacoes] = useState<Operacao[]>([]);
  async function atualizar(id: string) {
    try {
      const resultado = await central.consultar(id);
      setOperacoes((previous) =>
        previous.map((op) => (op.protocolo === id ? { ...op, resultado, erro: "" } : op)),
      );
    } catch (error) {
      setOperacoes((previous) =>
        previous.map((op) =>
          op.protocolo === id
            ? { ...op, erro: error instanceof Error ? error.message : "Falha na consulta." }
            : op,
        ),
      );
    }
  }
  useEffect(() => {
    const pendentes = operacoes.filter((op) => op.resultado.status === "PENDENTE" && !op.erro);
    if (!pendentes.length) return;
    const segundos = Math.min(
      ...pendentes.map((op) => (op.resultado.status === "PENDENTE" ? op.resultado.retryAfter : 2)),
    );
    const timer = setTimeout(() => {
      void Promise.all(pendentes.map((op) => atualizar(op.protocolo)));
    }, segundos * 1000);
    return () => clearTimeout(timer);
  }, [operacoes]);
  function adicionar(op: Operacao) {
    setOperacoes((previous) =>
      previous.some((item) => item.protocolo === op.protocolo) ? previous : [op, ...previous],
    );
  }
  return (
    <Context.Provider value={{ operacoes, adicionar, atualizar }}>{children}</Context.Provider>
  );
}
export function useOperacoes() {
  const context = useContext(Context);
  if (!context) throw new Error("OperacoesProvider ausente");
  return context;
}
