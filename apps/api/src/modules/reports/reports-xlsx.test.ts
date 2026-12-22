import { strFromU8, unzipSync } from "fflate";
import readXlsxFile from "read-excel-file/node";
import { describe, expect, it } from "vitest";
import {
  buildClientsWorkbook,
  buildProductsWorkbook,
  buildSalesWorkbook,
  type ClientsWorkbookInput,
  type ProductsWorkbookInput,
  type SalesWorkbookInput,
} from "./reports-xlsx";

// 14:05 em São Paulo.
const GENERATED_AT = new Date("2026-12-22T17:05:00.000Z");

const base = {
  period: { from: "2026-12-01", to: "2026-12-22" },
  search: undefined,
  order: "desc",
  generatedAt: GENERATED_AT,
} as const;

const productsInput = (
  overrides: Partial<ProductsWorkbookInput> = {},
): ProductsWorkbookInput => ({
  ...base,
  sort: "qty",
  summary: {
    productsCount: 2,
    qty: 5,
    soldCents: 133456,
    profitCents: -500,
    marginBps: 3250,
  },
  rows: [
    {
      productId: "p1",
      name: "Batom",
      qty: 3,
      soldCents: 123456,
      profitCents: 40000,
      marginBps: 3250,
    },
    {
      productId: null,
      name: "Base antiga",
      qty: 2,
      soldCents: 10000,
      profitCents: -500,
      marginBps: null,
    },
  ],
  ...overrides,
});

const clientsInput = (
  overrides: Partial<ClientsWorkbookInput> = {},
): ClientsWorkbookInput => ({
  ...base,
  sort: "soldCents",
  summary: {
    clientsCount: 1,
    salesCount: 2,
    soldCents: 25000,
    avgTicketCents: 12500,
    unlinked: { salesCount: 3, soldCents: 9990 },
  },
  rows: [
    {
      name: "Maria",
      whatsapp: "011987654321",
      salesCount: 2,
      soldCents: 25000,
      avgTicketCents: 12500,
      // 23:30 do dia 05 em São Paulo.
      lastSoldAt: "2026-12-06T02:30:00.000Z",
    },
  ],
  ...overrides,
});

const salesInput = (
  overrides: Partial<SalesWorkbookInput> = {},
): SalesWorkbookInput => ({
  ...base,
  sort: "soldAt",
  summary: {
    salesCount: 2,
    soldCents: 20000,
    profitCents: 5000,
    avgTicketCents: 10000,
    marginBps: 2500,
  },
  rows: [
    {
      // 00:10 do dia 11 em São Paulo.
      soldAt: "2026-12-11T03:10:00.000Z",
      clientName: "Ana",
      itemsQty: 2,
      totalCents: 15000,
      profitCents: 4000,
      status: "open",
    },
    {
      // 23:30 do dia 10 em São Paulo.
      soldAt: "2026-12-11T02:30:00.000Z",
      clientName: "Bia",
      itemsQty: 1,
      totalCents: 5000,
      profitCents: 1000,
      status: "completed",
    },
  ],
  ...overrides,
});

const emptyProducts = () =>
  productsInput({
    rows: [],
    summary: {
      productsCount: 0,
      qty: 0,
      soldCents: 0,
      profitCents: 0,
      marginBps: null,
    },
  });

const emptyClients = () =>
  clientsInput({
    rows: [],
    summary: {
      clientsCount: 0,
      salesCount: 0,
      soldCents: 0,
      avgTicketCents: null,
      unlinked: { salesCount: 0, soldCents: 0 },
    },
  });

const emptySales = () =>
  salesInput({
    rows: [],
    summary: {
      salesCount: 0,
      soldCents: 0,
      profitCents: 0,
      avgTicketCents: null,
      marginBps: null,
    },
  });

// `trim: false`: o leitor apara espaços por padrão.
const readSheets = async (content: Uint8Array) =>
  readXlsxFile(Buffer.from(content), { trim: false });

const readParts = (content: Uint8Array): Record<string, string> =>
  Object.fromEntries(
    Object.entries(unzipSync(content)).map(([path, bytes]) => [
      path,
      strFromU8(bytes),
    ]),
  );

const worksheetsOf = (parts: Record<string, string>): string[] =>
  Object.entries(parts)
    .filter(([path]) => /^xl\/worksheets\/sheet\d+\.xml$/.test(path))
    .map(([, xml]) => xml);

const utcDay = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

describe("buildProductsWorkbook", () => {
  it("gera a aba de dados com cabeçalhos, valores numéricos e produto excluído", async () => {
    const sheets = await readSheets(
      await buildProductsWorkbook(productsInput()),
    );

    expect(sheets.map(({ sheet }) => sheet)).toEqual(["Produtos", "Resumo"]);
    expect(sheets[0]?.data).toEqual([
      ["Produto", "Quantidade", "Vendido", "Lucro estimado", "Margem"],
      ["Batom", 3, 1234.56, 400, 0.325],
      ["Base antiga (excluído)", 2, 100, -5, null],
    ]);
  });

  it("gera o resumo com filtros, totais e data de geração", async () => {
    const sheets = await readSheets(
      await buildProductsWorkbook(
        productsInput({ search: "bat", sort: "name", order: "asc" }),
      ),
    );

    expect(sheets[1]?.data).toEqual([
      ["Relatório", "Produtos"],
      ["Período", "01/12/2026 a 22/12/2026"],
      ["Busca", "bat"],
      ["Ordenação", "Produto (crescente)"],
      ["Produtos", 2],
      ["Unidades", 5],
      ["Vendido", 1334.56],
      ["Lucro estimado", -5],
      ["Margem", 0.325],
      ["Gerado em", "22/12/2026 14:05"],
    ]);
  });

  it("conjunto vazio traz só cabeçalhos, somas em zero e margem vazia", async () => {
    const sheets = await readSheets(
      await buildProductsWorkbook(emptyProducts()),
    );

    expect(sheets[0]?.data).toEqual([
      ["Produto", "Quantidade", "Vendido", "Lucro estimado", "Margem"],
    ]);
    expect(sheets[1]?.data.slice(2, 9)).toEqual([
      ["Busca", "—"],
      ["Ordenação", "Quantidade (decrescente)"],
      ["Produtos", 0],
      ["Unidades", 0],
      ["Vendido", 0],
      ["Lucro estimado", 0],
      ["Margem", null],
    ]);
  });
});

describe("buildClientsWorkbook", () => {
  it("grava WhatsApp como texto e a última compra no dia local", async () => {
    const sheets = await readSheets(await buildClientsWorkbook(clientsInput()));

    expect(sheets.map(({ sheet }) => sheet)).toEqual(["Clientes", "Resumo"]);
    expect(sheets[0]?.data).toEqual([
      [
        "Cliente",
        "WhatsApp",
        "Compras",
        "Total",
        "Ticket médio",
        "Última compra",
      ],
      ["Maria", "011987654321", 2, 250, 125, utcDay("2026-12-05")],
    ]);
  });

  it("resume os totais e marca as vendas sem cliente como do período todo", async () => {
    const sheets = await readSheets(await buildClientsWorkbook(clientsInput()));

    expect(sheets[1]?.data.slice(3, 10)).toEqual([
      ["Ordenação", "Total (decrescente)"],
      ["Clientes", 1],
      ["Compras", 2],
      ["Total", 250],
      ["Ticket médio", 125],
      ["Vendas sem cliente vinculada (todo o período)", 3],
      ["Valor sem cliente vinculada (todo o período)", 99.9],
    ]);
  });

  it("conjunto vazio mantém as linhas de sem cliente e ticket vazio", async () => {
    const sheets = await readSheets(await buildClientsWorkbook(emptyClients()));

    expect(sheets[0]?.data).toHaveLength(1);
    expect(sheets[1]?.data.slice(4, 10)).toEqual([
      ["Clientes", 0],
      ["Compras", 0],
      ["Total", 0],
      ["Ticket médio", null],
      ["Vendas sem cliente vinculada (todo o período)", 0],
      ["Valor sem cliente vinculada (todo o período)", 0],
    ]);
  });
});

describe("buildSalesWorkbook", () => {
  it("usa o dia local nas datas e a situação em pt-BR", async () => {
    const sheets = await readSheets(await buildSalesWorkbook(salesInput()));

    expect(sheets.map(({ sheet }) => sheet)).toEqual(["Vendas", "Resumo"]);
    expect(sheets[0]?.data).toEqual([
      ["Data", "Cliente", "Itens", "Total", "Lucro estimado", "Situação"],
      [utcDay("2026-12-11"), "Ana", 2, 150, 40, "Em aberto"],
      [utcDay("2026-12-10"), "Bia", 1, 50, 10, "Concluída"],
    ]);
    expect(sheets[1]?.data.slice(3, 9)).toEqual([
      ["Ordenação", "Data (decrescente)"],
      ["Vendas", 2],
      ["Vendido", 200],
      ["Lucro estimado", 50],
      ["Ticket médio", 100],
      ["Margem", 0.25],
    ]);
  });

  it("conjunto vazio traz ticket médio e margem vazios", async () => {
    const sheets = await readSheets(await buildSalesWorkbook(emptySales()));

    expect(sheets[0]?.data).toHaveLength(1);
    expect(sheets[1]?.data.slice(4, 9)).toEqual([
      ["Vendas", 0],
      ["Vendido", 0],
      ["Lucro estimado", 0],
      ["Ticket médio", null],
      ["Margem", null],
    ]);
  });
});

describe("conteúdo de texto", () => {
  const rowNamed = (name: string): ProductsWorkbookInput["rows"][number] => ({
    productId: "p",
    name,
    qty: 1,
    soldCents: 100,
    profitCents: 0,
    marginBps: 0,
  });

  const readNames = async (names: string[]) => {
    const content = await buildProductsWorkbook(
      productsInput({ rows: names.map(rowNamed) }),
    );
    const sheets = await readSheets(content);
    return {
      parts: readParts(content),
      names: sheets[0]?.data.slice(1).map((row) => row[0]),
    };
  };

  it("mantém fórmulas aparentes e espaços como texto literal", async () => {
    const literals = ["=1+1", "@cmd", "+5511999999999", "  Ana  "];

    const { names, parts } = await readNames(literals);

    expect(names).toEqual(literals);
    for (const xml of worksheetsOf(parts)) {
      expect(xml).not.toMatch(/<f[\s/>]/);
    }
    // `t="s"` é o tipo texto (string compartilhada).
    expect(worksheetsOf(parts)[0]).toMatch(/<c r="A2" t="s">/);
  });

  it("escapa o padrão _xHHHH_ uma única vez", async () => {
    const { names, parts } = await readNames(["_x0041_"]);

    expect(names).toEqual(["_x0041_"]);
    expect(parts["xl/sharedStrings.xml"]).toContain("<t>_x005F_x0041_</t>");
  });

  it("remove caracteres fora de Char do XML 1.0 e preserva os demais", async () => {
    const { names, parts } = await readNames([
      "a\u0001b\uD800c\uDC00d\uFFFEe\uFFFF",
      "Rosa 🌹",
    ]);

    expect(names).toEqual(["abcde", "Rosa 🌹"]);
    const forbidden = [...(parts["xl/sharedStrings.xml"] ?? "")].filter(
      (char) => {
        const code = char.codePointAt(0) ?? 0;
        const isControl = code < 0x20 && ![0x09, 0x0a, 0x0d].includes(code);
        const isLoneSurrogate = code >= 0xd800 && code <= 0xdfff;
        return isControl || isLoneSurrogate || code === 0xfffe;
      },
    );
    expect(forbidden).toEqual([]);
  });

  it("limpa também o termo de busca gravado no resumo", async () => {
    const sheets = await readSheets(
      await buildProductsWorkbook(productsInput({ search: "=a\u0001b" })),
    );

    expect(sheets[1]?.data[2]).toEqual(["Busca", "=ab"]);
  });
});

describe("formatação do arquivo", () => {
  const builders = [
    { name: "produtos", build: () => buildProductsWorkbook(productsInput()) },
    { name: "clientes", build: () => buildClientsWorkbook(clientsInput()) },
    { name: "vendas", build: () => buildSalesWorkbook(salesInput()) },
    { name: "vazio", build: () => buildSalesWorkbook(emptySales()) },
  ];

  it.each(builders)(
    "define largura para todas as colunas das duas abas ($name)",
    async ({ build }) => {
      const worksheets = worksheetsOf(readParts(await build()));

      expect(worksheets).toHaveLength(2);
      for (const xml of worksheets) {
        const usedColumns = new Set(
          [...xml.matchAll(/<c r="([A-Z])\d+"/g)].map((match) => match[1]),
        );
        const widths = [...xml.matchAll(/<col [^>]*width="(\d+)"/g)];

        expect(widths).toHaveLength(usedColumns.size);
        for (const [, width] of widths) {
          expect(Number(width)).toBeGreaterThanOrEqual(12);
        }
      }
    },
  );

  it("declara moeda, percentual, data e negrito aplicado ao cabeçalho", async () => {
    const parts = readParts(await buildClientsWorkbook(clientsInput()));
    const productParts = readParts(
      await buildProductsWorkbook(productsInput()),
    );
    const styles = parts["xl/styles.xml"] ?? "";

    expect(styles).toContain('formatCode="&quot;R$&quot; #,##0.00"');
    expect(styles).toContain('formatCode="dd/mm/yyyy"');
    expect(productParts["xl/styles.xml"]).toContain('formatCode="0.0%"');

    const fonts = styles.match(/<font>.*?<\/font>/g) ?? [];
    const boldFontId = fonts.findIndex((font) => font.includes("<b/>"));
    const cellStyles =
      styles.match(/<cellXfs[^>]*>(.*?)<\/cellXfs>/)?.[1] ?? "";
    const boldStyleIndex = (cellStyles.match(/<xf [^>]*>/g) ?? []).findIndex(
      (xf) => xf.includes(`fontId="${boldFontId}"`),
    );
    expect(boldFontId).toBeGreaterThanOrEqual(0);
    expect(boldStyleIndex).toBeGreaterThanOrEqual(0);

    const headerCells = [
      ...(worksheetsOf(parts)[0] ?? "").matchAll(/<c r="[A-Z]1"[^>]*>/g),
    ];
    expect(headerCells).toHaveLength(6);
    for (const [cell] of headerCells) {
      expect(cell).toContain(`s="${boldStyleIndex}"`);
    }
  });
});
