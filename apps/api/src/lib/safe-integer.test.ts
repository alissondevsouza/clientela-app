import { describe, expect, it } from "vitest";
import { toSafeInteger } from "./safe-integer";

describe("toSafeInteger", () => {
  it("converte o agregado em string do driver", () => {
    expect(toSafeInteger("129900", "soldCents")).toBe(129900);
  });

  it("aceita zero e valores negativos (lucro pode ser negativo)", () => {
    expect(toSafeInteger(0, "soldCount")).toBe(0);
    expect(toSafeInteger("-500", "profitCents")).toBe(-500);
  });

  it("aceita exatamente o limite de inteiro seguro", () => {
    expect(toSafeInteger(String(Number.MAX_SAFE_INTEGER), "soldCents")).toBe(
      Number.MAX_SAFE_INTEGER,
    );
  });

  it("lança acima do limite, citando o campo e o valor", () => {
    const unsafe = "9007199254740992";

    expect(() => toSafeInteger(unsafe, "soldCents")).toThrow(
      `Agregado de soldCents excede a precisão inteira segura (${unsafe})`,
    );
  });

  it("lança para valor fracionário ou não numérico", () => {
    expect(() => toSafeInteger("10.5", "qty")).toThrow("Agregado de qty");
    expect(() => toSafeInteger("abc", "qty")).toThrow("Agregado de qty");
  });
});
