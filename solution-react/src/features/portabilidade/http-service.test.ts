import { afterEach, describe, expect, it, vi } from "vitest";
import { createHttpCentral } from "./http-service";
import { contaDestinoParaTexto, type Destino } from "./service";
afterEach(() => vi.unstubAllGlobals());
describe("Adaptador HTTP da Central", () => {
  it("envia autorização e consulta a agenda nos endpoints da Central", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ autorizacaoId: "auth-1" }), { status: 201 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              parcelaId: "P001",
              convenioId: "CONV01",
              valor: 150,
              dataDesconto: "2026-01-10",
              status: "ABERTA",
            },
          ]),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    const central = createHttpCentral("http://localhost:4000/");
    await expect(central.autorizar("BEN001", "CONV01")).resolves.toEqual({
      autorizacaoId: "auth-1",
    });
    await expect(central.agenda("BEN001")).resolves.toMatchObject([
      { parcelaId: "P001", convenioId: "CONV01" },
    ]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:4000/autorizacoes",
      "http://localhost:4000/beneficiarios/BEN001/agenda",
    ]);
  });
  it("mapeia operação pendente usando o retryAfterSegundos do corpo", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ status: "PENDENTE", motivoRejeicao: null, retryAfterSegundos: 3 }),
            { status: 200 },
          ),
        ),
    );
    expect(await createHttpCentral("https://central.example").consultar("abc")).toEqual({
      status: "PENDENTE",
      retryAfter: 3,
    });
  });
  it("usa 2 segundos como retryAfter padrão quando a Central não informa o intervalo", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ status: "PENDENTE", motivoRejeicao: null, retryAfterSegundos: null }),
            { status: 200 },
          ),
        ),
    );
    expect(await createHttpCentral("https://central.example").consultar("abc")).toEqual({
      status: "PENDENTE",
      retryAfter: 2,
    });
  });
  it("mapeia uma operação resolvida com erro de integração", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: "ERRO",
            motivoRejeicao: "Protocolo não encontrado na Central",
            retryAfterSegundos: null,
          }),
          { status: 200 },
        ),
      ),
    );
    expect(await createHttpCentral("https://central.example").consultar("abc")).toEqual({
      status: "ERRO",
      motivoRejeicao: "Protocolo não encontrado na Central",
    });
  });
  it("propaga 503 e a mensagem da Central", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            erro: "Central indisponível no momento (simulado). Tente novamente.",
          }),
          { status: 503 },
        ),
      ),
    );
    await expect(
      createHttpCentral("https://central.example").consultar("abc"),
    ).rejects.toMatchObject({
      status: 503,
      message: "Central indisponível no momento (simulado). Tente novamente.",
    });
  });
  it("envia parcelas e conta de destino ao backend Java, com a chave de idempotência no header", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ protocolo: "abc" }), { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    const contaDestino: Destino = {
      banco: "001",
      agencia: "0001",
      conta: "12345-6",
      tipo: "CORRENTE",
    };

    await createHttpCentral("https://central.example").criar({
      beneficiarioId: "BEN001",
      parcelaIds: ["P001"],
      contaDestino,
      chaveIdempotencia: "intencao",
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({
      beneficiarioId: "BEN001",
      parcelaIds: ["P001"],
      contaDestino: contaDestinoParaTexto(contaDestino),
    });
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe("intencao");
  });
});
