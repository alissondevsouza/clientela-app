import { describe, expect, it } from "vitest";
import { formatBRL, formatLocalDateBr } from "./format";
import {
  formatMarginBps,
  formatOptionalBRL,
  isNegativeAmount,
  isNegativeMargin,
  unlinkedSalesNote,
} from "./reports-format";

describe("formatMarginBps (RF-34)", () => {
  it.each([
    [3250, "32,5%"],
    [10_000, "100,0%"],
    [0, "0,0%"],
    [-1250, "-12,5%"],
    [null, "—"],
  ])("%s → %s", (bps, expected) => {
    expect(formatMarginBps(bps)).toBe(expected);
  });
});

describe("margem que arredonda para zero (RF-34)", () => {
  it.each([-1, -3, -4])("%i bps sai sem sinal e sem destaque", (bps) => {
    expect(formatMarginBps(bps)).toBe("0,0%");
    expect(isNegativeMargin(bps)).toBe(false);
  });

  it.each([
    [-5, "-0,1%"],
    [-1250, "-12,5%"],
  ])("%i bps mantém sinal e destaque", (bps, expected) => {
    expect(formatMarginBps(bps)).toBe(expected);
    expect(isNegativeMargin(bps)).toBe(true);
  });

  it("zero, positivo e nulo não são destacados", () => {
    expect(isNegativeMargin(0)).toBe(false);
    expect(isNegativeMargin(3250)).toBe(false);
    expect(isNegativeMargin(null)).toBe(false);
  });
});

describe("valores (RF-34)", () => {
  it("moeda negativa sai com sinal", () => {
    expect(formatOptionalBRL(-1050)).toBe(formatBRL(-1050));
    expect(formatOptionalBRL(-1050)).toMatch(/^-R\$\s10,50$/);
  });

  it("ticket nulo vira travessão", () => {
    expect(formatOptionalBRL(null)).toBe("—");
  });

  it("só valor abaixo de zero é destacado como negativo", () => {
    expect(isNegativeAmount(-1)).toBe(true);
    expect(isNegativeAmount(0)).toBe(false);
    expect(isNegativeAmount(null)).toBe(false);
  });

  it("data usa o dia local quando o instante já virou o dia em UTC", () => {
    expect(formatLocalDateBr("2026-12-23T02:30:00.000Z")).toBe("22/12/2026");
  });
});

describe("unlinkedSalesNote (RF-35)", () => {
  it("não há nota sem vendas desvinculadas", () => {
    expect(unlinkedSalesNote({ salesCount: 0, soldCents: 0 })).toBeNull();
  });

  it("singular", () => {
    expect(unlinkedSalesNote({ salesCount: 1, soldCents: 5990 })).toBe(
      `1 venda sem cliente vinculada (${formatBRL(5990)}) não aparece nesta lista`,
    );
  });

  it("plural", () => {
    expect(unlinkedSalesNote({ salesCount: 3, soldCents: 15_000 })).toBe(
      `3 vendas sem cliente vinculada (${formatBRL(15_000)}) não aparecem nesta lista`,
    );
  });
});
