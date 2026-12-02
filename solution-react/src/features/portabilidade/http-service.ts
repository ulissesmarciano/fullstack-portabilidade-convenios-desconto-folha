import {
  contaDestinoParaTexto,
  ErroIntegracao,
  type CentralService,
  type Parcela,
  type Resultado,
} from "./service";
// Nenhuma credencial, assinatura ou segredo deve ser colocado neste adaptador.
export function createHttpCentral(baseUrl: string): CentralService {
  const base = baseUrl.replace(/\/$/, "");
  async function request(path: string, body?: unknown, extraHeaders?: Record<string, string>) {
    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method: body === undefined ? "GET" : "POST",
        ...(body === undefined
          ? {}
          : {
              headers: { "Content-Type": "application/json", ...extraHeaders },
              body: JSON.stringify(body),
            }),
      });
    } catch {
      throw new ErroIntegracao("Não foi possível conectar à Central. Tente novamente.", 0);
    }
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { erro?: string } | null;
      throw new ErroIntegracao(
        payload?.erro ?? "A Central não conseguiu concluir a solicitação.",
        response.status,
      );
    }
    return response;
  }
  return {
    async autorizar(beneficiarioId, convenioId) {
      return (await request("/autorizacoes", { beneficiarioId, convenioId })).json() as Promise<{
        autorizacaoId: string;
      }>;
    },
    async agenda(id) {
      const rows = (await (
        await request(`/beneficiarios/${encodeURIComponent(id)}/agenda`)
      ).json()) as Array<Parcela & { parcelaid?: string; convenioid?: string }>;
      return rows.map((row) => ({
        ...row,
        parcelaId: row.parcelaId ?? row.parcelaid ?? "",
        convenioId: row.convenioId ?? row.convenioid ?? "",
      }));
    },
    async criar(input) {
      const response = await request(
        "/operacoes-portabilidade",
        {
          beneficiarioId: input.beneficiarioId,
          parcelaIds: input.parcelaIds,
          contaDestino: contaDestinoParaTexto(input.contaDestino),
        },
        { "Idempotency-Key": input.chaveIdempotencia },
      );
      return response.json() as Promise<{ protocolo: string }>;
    },
    async consultar(protocolo) {
      const body = (await (
        await request(`/operacoes-portabilidade/${encodeURIComponent(protocolo)}`)
      ).json()) as {
        status: Resultado["status"];
        motivoRejeicao: string | null;
        retryAfterSegundos: number | null;
      };
      if (body.status === "PENDENTE") {
        return { status: "PENDENTE", retryAfter: body.retryAfterSegundos ?? 2 };
      }
      return { status: body.status, motivoRejeicao: body.motivoRejeicao };
    },
  };
}

export const central = createHttpCentral(import.meta.env["VITE_CENTRAL_URL"] || "");
