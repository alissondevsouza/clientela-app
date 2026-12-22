import { appLocalDateIso, appLocalTimeHm } from "@clientela/shared";
import writeXlsxFile, { type Cell, type Row } from "write-excel-file/node";

// ---------------------------------------------------------------------------
// Tipos de entrada
// ---------------------------------------------------------------------------

export type XlsxOrder = "asc" | "desc";

export type WorkbookInput<Sort extends string, Summary, ReportRow> = {
  period: { from: string; to: string };
  search: string | undefined;
  sort: Sort;
  order: XlsxOrder;
  summary: Summary;
  rows: readonly ReportRow[];
  generatedAt: Date;
};

export type ProductsWorkbookInput = WorkbookInput<
  "qty" | "soldCents" | "profitCents" | "marginBps" | "name",
  {
    productsCount: number;
    qty: number;
    soldCents: number;
    profitCents: number;
    marginBps: number | null;
  },
  {
    productId: string | null;
    name: string;
    qty: number;
    soldCents: number;
    profitCents: number;
    marginBps: number | null;
  }
>;

export type ClientsWorkbookInput = WorkbookInput<
  "soldCents" | "salesCount" | "avgTicketCents" | "lastSoldAt" | "name",
  {
    clientsCount: number;
    salesCount: number;
    soldCents: number;
    avgTicketCents: number | null;
    unlinked: { salesCount: number; soldCents: number };
  },
  {
    name: string;
    whatsapp: string;
    salesCount: number;
    soldCents: number;
    avgTicketCents: number;
    lastSoldAt: string;
  }
>;

export type SalesWorkbookInput = WorkbookInput<
  "soldAt" | "totalCents" | "profitCents" | "clientName",
  {
    salesCount: number;
    soldCents: number;
    profitCents: number;
    avgTicketCents: number | null;
    marginBps: number | null;
  },
  {
    soldAt: string;
    clientName: string;
    itemsQty: number;
    totalCents: number;
    profitCents: number;
    status: "open" | "completed";
  }
>;

// ---------------------------------------------------------------------------
// Células
// ---------------------------------------------------------------------------

const MONEY_FORMAT = '"R$" #,##0.00';
const PERCENT_FORMAT = "0.0%";
const DATE_FORMAT = "dd/mm/yyyy";

const CENTS_PER_REAL = 100;
const BPS_PER_UNIT = 10_000;

// Complemento da produção `Char` do XML 1.0; a flag `u` faz o surrogate sem par
// casar sozinho, sem quebrar pares válidos.
const NON_XML_CHARS =
  /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const stripInvalidXmlChars = (value: string): string =>
  value.replace(NON_XML_CHARS, "");

// O padrão `_xHHHH_` do OOXML NÃO é escapado aqui: a biblioteca já o faz, e um
// segundo escape apareceria na planilha. O teste do gerador protege isso.
const textCell = (value: string): Cell => ({
  type: String,
  value: stripInvalidXmlChars(value),
});

const headerCell = (value: string): Cell => ({
  type: String,
  value,
  fontWeight: "bold",
});

const countCell = (value: number): Cell => ({ type: Number, value });

const centsToReais = (cents: number): number => cents / CENTS_PER_REAL;

const moneyCell = (cents: number | null): Cell =>
  cents === null
    ? null
    : { type: Number, value: centsToReais(cents), format: MONEY_FORMAT };

const marginCell = (bps: number | null): Cell =>
  bps === null
    ? null
    : { type: Number, value: bps / BPS_PER_UNIT, format: PERCENT_FORMAT };

// A data do Excel não tem fuso e é serializada pelo componente UTC: o dia local
// vai como meia-noite UTC.
const dateCell = (isoInstant: string): Cell => ({
  type: Date,
  value: new Date(`${appLocalDateIso(isoInstant)}T00:00:00.000Z`),
  format: DATE_FORMAT,
});

// ---------------------------------------------------------------------------
// Planilha
// ---------------------------------------------------------------------------

type Column<ReportRow> = {
  header: string;
  width: number;
  cell: (row: ReportRow) => Cell;
};

type SummaryLine = readonly [label: string, value: Cell];

const NAME_WIDTH = 40;
const COUNT_WIDTH = 14;
const MONEY_WIDTH = 18;
const PERCENT_WIDTH = 12;
const DATE_WIDTH = 16;
const WHATSAPP_WIDTH = 18;
const STATUS_WIDTH = 14;
const SUMMARY_LABEL_WIDTH = 50;
const SUMMARY_VALUE_WIDTH = 40;

const SUMMARY_SHEET_NAME = "Resumo";
const EMPTY_SEARCH_LABEL = "—";
const DELETED_PRODUCT_SUFFIX = " (excluído)";

const ORDER_LABELS: Record<XlsxOrder, string> = {
  asc: "crescente",
  desc: "decrescente",
};

const STATUS_LABELS: Record<
  SalesWorkbookInput["rows"][number]["status"],
  string
> = {
  open: "Em aberto",
  completed: "Concluída",
};

const formatIsoDate = (dateIso: string): string =>
  dateIso.split("-").toReversed().join("/");

const formatGeneratedAt = (instant: Date): string => {
  const iso = instant.toISOString();
  return `${formatIsoDate(appLocalDateIso(iso))} ${appLocalTimeHm(iso)}`;
};

type BuildWorkbookParams<ReportRow> = {
  sheetName: string;
  columns: readonly Column<ReportRow>[];
  input: WorkbookInput<string, unknown, ReportRow>;
  sortLabel: string;
  totals: readonly SummaryLine[];
};

const buildWorkbook = async <ReportRow>({
  sheetName,
  columns,
  input,
  sortLabel,
  totals,
}: BuildWorkbookParams<ReportRow>): Promise<Uint8Array<ArrayBuffer>> => {
  const data: Row[] = [
    columns.map((column) => headerCell(column.header)),
    ...input.rows.map((row) => columns.map((column) => column.cell(row))),
  ];
  const { from, to } = input.period;
  const summaryLines: readonly SummaryLine[] = [
    ["Relatório", textCell(sheetName)],
    ["Período", textCell(`${formatIsoDate(from)} a ${formatIsoDate(to)}`)],
    ["Busca", textCell(input.search ?? EMPTY_SEARCH_LABEL)],
    ["Ordenação", textCell(`${sortLabel} (${ORDER_LABELS[input.order]})`)],
    ...totals,
    ["Gerado em", textCell(formatGeneratedAt(input.generatedAt))],
  ];

  const file = await writeXlsxFile([
    {
      sheet: sheetName,
      columns: columns.map(({ width }) => ({ width })),
      data,
    },
    {
      sheet: SUMMARY_SHEET_NAME,
      columns: [{ width: SUMMARY_LABEL_WIDTH }, { width: SUMMARY_VALUE_WIDTH }],
      data: summaryLines.map(([label, value]) => [textCell(label), value]),
    },
  ]).toArrayBuffer();

  return new Uint8Array(file);
};

// ---------------------------------------------------------------------------
// Relatórios
// ---------------------------------------------------------------------------

const PRODUCTS_HEADERS = {
  name: "Produto",
  qty: "Quantidade",
  soldCents: "Vendido",
  profitCents: "Lucro estimado",
  marginBps: "Margem",
} satisfies Record<ProductsWorkbookInput["sort"], string>;

const PRODUCTS_COLUMNS: readonly Column<
  ProductsWorkbookInput["rows"][number]
>[] = [
  {
    header: PRODUCTS_HEADERS.name,
    width: NAME_WIDTH,
    cell: (row) =>
      textCell(
        row.productId === null
          ? `${row.name}${DELETED_PRODUCT_SUFFIX}`
          : row.name,
      ),
  },
  {
    header: PRODUCTS_HEADERS.qty,
    width: COUNT_WIDTH,
    cell: (row) => countCell(row.qty),
  },
  {
    header: PRODUCTS_HEADERS.soldCents,
    width: MONEY_WIDTH,
    cell: (row) => moneyCell(row.soldCents),
  },
  {
    header: PRODUCTS_HEADERS.profitCents,
    width: MONEY_WIDTH,
    cell: (row) => moneyCell(row.profitCents),
  },
  {
    header: PRODUCTS_HEADERS.marginBps,
    width: PERCENT_WIDTH,
    cell: (row) => marginCell(row.marginBps),
  },
];

const CLIENTS_HEADERS = {
  name: "Cliente",
  salesCount: "Compras",
  soldCents: "Total",
  avgTicketCents: "Ticket médio",
  lastSoldAt: "Última compra",
} satisfies Record<ClientsWorkbookInput["sort"], string>;

const CLIENTS_COLUMNS: readonly Column<ClientsWorkbookInput["rows"][number]>[] =
  [
    {
      header: CLIENTS_HEADERS.name,
      width: NAME_WIDTH,
      cell: (row) => textCell(row.name),
    },
    {
      header: "WhatsApp",
      width: WHATSAPP_WIDTH,
      cell: (row) => textCell(row.whatsapp),
    },
    {
      header: CLIENTS_HEADERS.salesCount,
      width: COUNT_WIDTH,
      cell: (row) => countCell(row.salesCount),
    },
    {
      header: CLIENTS_HEADERS.soldCents,
      width: MONEY_WIDTH,
      cell: (row) => moneyCell(row.soldCents),
    },
    {
      header: CLIENTS_HEADERS.avgTicketCents,
      width: MONEY_WIDTH,
      cell: (row) => moneyCell(row.avgTicketCents),
    },
    {
      header: CLIENTS_HEADERS.lastSoldAt,
      width: DATE_WIDTH,
      cell: (row) => dateCell(row.lastSoldAt),
    },
  ];

const SALES_HEADERS = {
  soldAt: "Data",
  clientName: "Cliente",
  totalCents: "Total",
  profitCents: "Lucro estimado",
} satisfies Record<SalesWorkbookInput["sort"], string>;

const SALES_COLUMNS: readonly Column<SalesWorkbookInput["rows"][number]>[] = [
  {
    header: SALES_HEADERS.soldAt,
    width: DATE_WIDTH,
    cell: (row) => dateCell(row.soldAt),
  },
  {
    header: SALES_HEADERS.clientName,
    width: NAME_WIDTH,
    cell: (row) => textCell(row.clientName),
  },
  {
    header: "Itens",
    width: COUNT_WIDTH,
    cell: (row) => countCell(row.itemsQty),
  },
  {
    header: SALES_HEADERS.totalCents,
    width: MONEY_WIDTH,
    cell: (row) => moneyCell(row.totalCents),
  },
  {
    header: SALES_HEADERS.profitCents,
    width: MONEY_WIDTH,
    cell: (row) => moneyCell(row.profitCents),
  },
  {
    header: "Situação",
    width: STATUS_WIDTH,
    cell: (row) => textCell(STATUS_LABELS[row.status]),
  },
];

export const buildProductsWorkbook = (
  input: ProductsWorkbookInput,
): Promise<Uint8Array<ArrayBuffer>> => {
  const { summary } = input;
  return buildWorkbook({
    sheetName: "Produtos",
    columns: PRODUCTS_COLUMNS,
    input,
    sortLabel: PRODUCTS_HEADERS[input.sort],
    totals: [
      ["Produtos", countCell(summary.productsCount)],
      ["Unidades", countCell(summary.qty)],
      ["Vendido", moneyCell(summary.soldCents)],
      ["Lucro estimado", moneyCell(summary.profitCents)],
      ["Margem", marginCell(summary.marginBps)],
    ],
  });
};

export const buildClientsWorkbook = (
  input: ClientsWorkbookInput,
): Promise<Uint8Array<ArrayBuffer>> => {
  const { summary } = input;
  return buildWorkbook({
    sheetName: "Clientes",
    columns: CLIENTS_COLUMNS,
    input,
    sortLabel: CLIENTS_HEADERS[input.sort],
    totals: [
      ["Clientes", countCell(summary.clientsCount)],
      ["Compras", countCell(summary.salesCount)],
      ["Total", moneyCell(summary.soldCents)],
      ["Ticket médio", moneyCell(summary.avgTicketCents)],
      [
        "Vendas sem cliente vinculada (todo o período)",
        countCell(summary.unlinked.salesCount),
      ],
      [
        "Valor sem cliente vinculada (todo o período)",
        moneyCell(summary.unlinked.soldCents),
      ],
    ],
  });
};

export const buildSalesWorkbook = (
  input: SalesWorkbookInput,
): Promise<Uint8Array<ArrayBuffer>> => {
  const { summary } = input;
  return buildWorkbook({
    sheetName: "Vendas",
    columns: SALES_COLUMNS,
    input,
    sortLabel: SALES_HEADERS[input.sort],
    totals: [
      ["Vendas", countCell(summary.salesCount)],
      ["Vendido", moneyCell(summary.soldCents)],
      ["Lucro estimado", moneyCell(summary.profitCents)],
      ["Ticket médio", moneyCell(summary.avgTicketCents)],
      ["Margem", marginCell(summary.marginBps)],
    ],
  });
};
