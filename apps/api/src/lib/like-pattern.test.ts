import { describe, expect, it } from "vitest";
import { escapeLikePattern } from "./like-pattern";

describe("escapeLikePattern", () => {
  it("escapa o curinga %", () => {
    expect(escapeLikePattern("50%")).toBe("50\\%");
  });

  it("escapa o curinga _", () => {
    expect(escapeLikePattern("a_b")).toBe("a\\_b");
  });

  it("escapa a própria barra invertida", () => {
    expect(escapeLikePattern("a\\b")).toBe("a\\\\b");
  });

  it("escapa todas as ocorrências, sem escapar duas vezes", () => {
    expect(escapeLikePattern("%_\\%")).toBe("\\%\\_\\\\\\%");
  });

  it("não altera termo sem curingas, inclusive vazio", () => {
    expect(escapeLikePattern("Batom Matte")).toBe("Batom Matte");
    expect(escapeLikePattern("")).toBe("");
  });
});
