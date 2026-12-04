import { describe, expect, it } from "vitest";
import { formatPhoneForDisplay, phoneDigits } from "./phone-display";

describe("formatPhoneForDisplay", () => {
  it("celular BR de 13 dígitos", () => {
    expect(formatPhoneForDisplay("5527995130758")).toBe("(27) 99513-0758");
  });

  it("fixo BR de 12 dígitos", () => {
    expect(formatPhoneForDisplay("552733334444")).toBe("(27) 3333-4444");
  });

  it("número não BR vira +dígitos", () => {
    expect(formatPhoneForDisplay("14155550123")).toBe("+14155550123");
    expect(formatPhoneForDisplay("351912345678")).toBe("+351912345678");
  });

  it("começa com 55 mas tamanho fora do padrão BR vira +dígitos", () => {
    expect(formatPhoneForDisplay("55279951")).toBe("+55279951");
    expect(formatPhoneForDisplay("55279951307589")).toBe("+55279951307589");
  });

  it("limpa +, espaços, hífens e parênteses antes de formatar", () => {
    expect(formatPhoneForDisplay("+55 (27) 99513-0758")).toBe(
      "(27) 99513-0758",
    );
    expect(formatPhoneForDisplay("+55 27 3333-4444")).toBe("(27) 3333-4444");
    expect(formatPhoneForDisplay("+1 415-555-0123")).toBe("+14155550123");
  });

  it("sem dígitos devolve vazio", () => {
    expect(formatPhoneForDisplay("")).toBe("");
    expect(formatPhoneForDisplay("abc")).toBe("");
  });
});

describe("phoneDigits", () => {
  it("remove tudo que não é dígito", () => {
    expect(phoneDigits("+55 (27) 99513-0758")).toBe("5527995130758");
  });
});
