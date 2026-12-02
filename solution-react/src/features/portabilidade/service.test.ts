import { describe, it, expect } from "vitest";
import { elegivel, totalParcelas, type Parcela } from "./service";
describe("Regras locais de parcelas", () => {
  it("seleciona apenas parcelas abertas e soma apenas as solicitadas", () => {
    const parcelas: Parcela[] = [
      {
        parcelaId: "P001",
        convenioId: "CONV01",
        valor: 150,
        dataDesconto: "2026-01-10",
        status: "ABERTA",
      },
      {
        parcelaId: "P002",
        convenioId: "CONV01",
        valor: 150,
        dataDesconto: "2026-02-10",
        status: "PORTADA",
      },
    ];
    expect(elegivel(parcelas[0]!)).toBe(true);
    expect(elegivel(parcelas[1]!)).toBe(false);
    expect(totalParcelas(parcelas, ["P001", "P002"])).toBe(150);
    expect(totalParcelas(parcelas, [])).toBe(0);
  });
});
