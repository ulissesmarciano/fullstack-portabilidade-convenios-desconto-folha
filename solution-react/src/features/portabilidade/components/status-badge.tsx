export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status-badge status-${status.toLowerCase()}`}>
      <span />
      {status === "PENDENTE"
        ? "Pendente"
        : status === "CONFIRMADA"
          ? "Confirmada"
          : status === "REJEITADA"
            ? "Rejeitada"
            : status === "ERRO"
              ? "Erro"
              : "Aberta"}
    </span>
  );
}
