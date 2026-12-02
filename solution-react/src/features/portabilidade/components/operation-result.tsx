import { Check, Clock3, Copy, RefreshCw, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useOperacoes, type Operacao } from "../context";
import { dinheiro } from "../service";
import { StatusBadge } from "./status-badge";
export function OperationResult({ operacao }: { operacao: Operacao }) {
  const { atualizar } = useOperacoes();
  const [copiado, setCopiado] = useState(false);
  const [atualizando, setAtualizando] = useState(false);
  const status = operacao.resultado.status;
  async function copiar() {
    try {
      await navigator.clipboard.writeText(operacao.protocolo);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }
  return (
    <div className="result-content">
      <span className={`result-icon status-${status.toLowerCase()}`}>
        {status === "CONFIRMADA" ? (
          <Check />
        ) : status === "REJEITADA" ? (
          <X />
        ) : status === "ERRO" ? (
          <TriangleAlert />
        ) : (
          <Clock3 />
        )}
      </span>
      <StatusBadge status={status} />
      <h2>
        {status === "PENDENTE"
          ? "Solicitação em processamento"
          : status === "CONFIRMADA"
            ? "Portabilidade confirmada"
            : status === "ERRO"
              ? "Erro ao processar portabilidade"
              : "Portabilidade rejeitada"}
      </h2>
      <p>
        {status === "PENDENTE"
          ? "Aguardando o retorno da Central de Convênios."
          : status === "CONFIRMADA"
            ? (operacao.resultado.motivoRejeicao ?? "A operação foi concluída com sucesso.")
            : (operacao.resultado.motivoRejeicao ?? "Não foi possível concluir a operação.")}
      </p>
      <div className="protocol">
        <small>PROTOCOLO DA OPERAÇÃO</small>
        <div>
          <code>{operacao.protocolo}</code>
          <Button
            variant="ghost"
            size="icon"
            title={copiado ? "Copiado" : "Copiar protocolo"}
            aria-label="Copiar protocolo"
            onClick={copiar}
          >
            {copiado ? <Check /> : <Copy />}
          </Button>
        </div>
      </div>
      <div className="result-summary">
        <span>{operacao.beneficiarioId}</span>
        <span>{operacao.quantidade} parcela(s)</span>
        <strong>{dinheiro(operacao.valor)}</strong>
      </div>
      {operacao.erro && (
        <p role="alert" className="error-message">
          {operacao.erro}
        </p>
      )}
      {status === "PENDENTE" && (
        <>
          <p className="small-note">
            {operacao.erro
              ? "A consulta automática foi pausada. Tente atualizar."
              : "Consulta automática a cada 2 segundos."}
          </p>
          <Button
            variant="outline"
            disabled={atualizando}
            onClick={async () => {
              setAtualizando(true);
              await atualizar(operacao.protocolo);
              setAtualizando(false);
            }}
          >
            <RefreshCw className={atualizando ? "spin" : ""} />
            Atualizar status
          </Button>
        </>
      )}
    </div>
  );
}
