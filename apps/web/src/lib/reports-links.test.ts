import { describe, expect, it } from "vitest";
import {
  clientsReportHref,
  productRowTarget,
  productsReportHref,
  reportsHref,
  salesReportHref,
} from "./reports-links";

const PERIOD = { startDate: "2026-11-01", endDate: "2026-11-30" };
const PRODUCT_ID = "018f9c2e-3333-7b3d-9e21-0a1b2c3d4e5f";

describe("links dos relatórios (RF-36)", () => {
  it("leva o período resolvido da home como from/to", () => {
    expect(productsReportHref(PERIOD)).toBe(
      "/crm/reports/products?from=2026-11-01&to=2026-11-30",
    );
    expect(clientsReportHref(PERIOD)).toBe(
      "/crm/reports/clients?from=2026-11-01&to=2026-11-30",
    );
  });

  it("sem período aponta para a rota pura", () => {
    expect(reportsHref()).toBe("/crm/reports");
    expect(productsReportHref()).toBe("/crm/reports/products");
    expect(clientsReportHref()).toBe("/crm/reports/clients");
    expect(salesReportHref()).toBe("/crm/reports/sales");
  });
});

describe("productRowTarget (RF-35)", () => {
  it("produto existente leva à tela do produto", () => {
    expect(productRowTarget(PRODUCT_ID)).toEqual({
      href: `/crm/products/${PRODUCT_ID}`,
      note: null,
    });
  });

  it("produto excluído fica sem link, com indicação", () => {
    expect(productRowTarget(null)).toEqual({ href: null, note: "excluído" });
  });
});
