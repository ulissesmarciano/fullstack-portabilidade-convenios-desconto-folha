import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, FileClock, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOperacoes } from "@/features/portabilidade/context";
import { central, dinheiro, type Resultado } from "@/features/portabilidade/service";
import { OperationResult } from "@/features/portabilidade/components/operation-result";
import { StatusBadge } from "@/features/portabilidade/components/status-badge";

export function OperacoesPage() {
  const { operacoes } = useOperacoes();
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Resultado | null>(null);
  const [busy, setBusy] = useState(false);
  const op = operacoes.find((o) => o.protocolo === selected);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACOMPANHAMENTO</p>
          <h1>Operações</h1>
          <p className="page-description">Cada solicitação, do envio ao resultado.</p>
        </div>
        <Button asChild>
          <Link to="/">
            Nova portabilidade
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <form
        className="protocol-search"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          setResult(null);
          try {
            const response = await central.consultar(query.trim());
            const found = operacoes.find((o) => o.protocolo === query.trim());
            if (found) setSelected(found.protocolo);
            else setResult(response);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Falha na consulta.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field" htmlFor="protocol-input">
          Consultar protocolo
          <input
            id="protocol-input"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite o protocolo da operação"
          />
        </label>
        <Button type="submit" disabled={busy}>
          <Search />
          {busy ? "Consultando…" : "Consultar"}
        </Button>
      </form>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      {result && (
        <div className="query-result">
          <StatusBadge status={result.status} />
          {result.status !== "PENDENTE" && result.motivoRejeicao}
        </div>
      )}
      <div className="section-heading">
        <h2>Operações nesta sessão</h2>
        <span className="step-caption">{operacoes.length} registro(s)</span>
      </div>
      {operacoes.length === 0 ? (
        <div className="empty-state operations-empty">
          <FileClock size={38} />
          <h2>Nenhuma operação registrada</h2>
          <p>Suas solicitações aparecerão aqui.</p>
          <Button asChild variant="outline">
            <Link to="/">Iniciar portabilidade</Link>
          </Button>
        </div>
      ) : (
        <div className="operations-list">
          {operacoes.map((o) => (
            <Button
              variant="outline"
              key={o.protocolo}
              className="operation-row"
              onClick={() => setSelected(o.protocolo)}
            >
              <span>
                <strong>{o.beneficiarioId}</strong>
                <small>{o.protocolo}</small>
              </span>
              <span>{new Date(o.criadaEm).toLocaleString("pt-BR")}</span>
              <strong>{dinheiro(o.valor)}</strong>
              <StatusBadge status={o.resultado.status} />
              <ArrowRight />
            </Button>
          ))}
        </div>
      )}
      {op && (
        <section className="flow-panel operation-detail">
          <OperationResult operacao={op} />
        </section>
      )}
    </>
  );
}
