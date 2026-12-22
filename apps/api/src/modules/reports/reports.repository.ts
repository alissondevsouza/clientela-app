import {
  type ClientsReportSort,
  PERCENT_BASIS_POINTS,
  type ProductsReportSort,
  type ReportOrder,
  type SaleStatus,
  type SalesReportSort,
  type SalesReportStatus,
} from "@clientela/shared";
import {
  and,
  eq,
  ilike,
  isNull,
  type SQL,
  type SQLWrapper,
  sql,
} from "drizzle-orm";
import type { Database } from "../../db/client";
import { soldScopeConditions } from "../../db/derived-expressions";
import { clients, products, saleItems, sales } from "../../db/schema";
import { escapeLikePattern } from "../../lib/like-pattern";
import { toSafeInteger } from "../../lib/safe-integer";
import type {
  ClientsExportData,
  ClientsReportData,
  ProductsReportData,
  ReportQueryParams,
  ReportsRepositoryPort,
  SalesReportData,
} from "./reports.service";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Coluna pedida na ordenação. `expression` vem sempre de um mapa fechado
// `Record<Sort, SQL>` da própria query — nunca da string recebida (security.md).
// `NULLS LAST` vale nos dois sentidos (RF-12).
export const sortBy = (expression: SQLWrapper, order: ReportOrder): SQL =>
  order === "asc"
    ? sql`${expression} ASC NULLS LAST`
    : sql`${expression} DESC NULLS LAST`;

// Padrão "contém" para `ilike()`, com o termo tratado como literal (RF-08).
export const containsPattern = (term: string): string =>
  `%${escapeLikePattern(term)}%`;

// Somas sobre `sale_items` pelos snapshots do item (ADR-0014). `::bigint` antes
// de multiplicar para não estourar `integer`.
const itemsSoldCentsExpression = sql<string>`SUM(${saleItems.unitPriceCents}::bigint * ${saleItems.qty})`;
const itemsProfitCentsExpression = sql<string>`SUM((${saleItems.unitPriceCents} - ${saleItems.costCents})::bigint * ${saleItems.qty})`;

// Margem em pontos-base: `ROUND(numeric)` leva o meio ponto para longe do zero;
// vendido zero resulta em NULL.
const marginBpsExpression = (
  profitCents: SQLWrapper,
  soldCents: SQLWrapper,
): SQL<string | null> =>
  sql<
    string | null
  >`ROUND((${profitCents})::numeric * ${sql.raw(String(PERCENT_BASIS_POINTS))} / NULLIF(${soldCents}, 0))`;

// Ticket médio truncado para baixo, como `averageTicketCents` da home; sem
// venda resulta em NULL.
const avgTicketCentsExpression = (
  soldCents: SQLWrapper,
  salesCount: SQLWrapper,
): SQL<string | null> =>
  sql<string | null>`FLOOR((${soldCents})::numeric / NULLIF(${salesCount}, 0))`;

const toNullableSafeInteger = (
  value: string | null,
  field: string,
): number | null => (value === null ? null : toSafeInteger(value, field));

const queryProductsReport = async (
  tx: Transaction,
  consultantId: string,
  {
    bounds,
    search,
    sort,
    order,
    limit,
    offset,
  }: ReportQueryParams<ProductsReportSort>,
): Promise<ProductsReportData> => {
  // Mesmo agrupamento do "Mais vendidos" do painel (RF-10): renomear não divide
  // o produto e item de produto excluído agrupa pelo snapshot do nome.
  const groupKey = sql<string>`COALESCE(${saleItems.productId}::text, 'snapshot:' || ${saleItems.productName})`;
  const pattern = search === undefined ? undefined : containsPattern(search);

  // A busca vai no HAVING para selecionar o grupo inteiro: no WHERE, um produto
  // renomeado perderia os itens gravados com o outro nome (RF-13).
  const grouped = tx
    .select({
      groupKey: groupKey.as("group_key"),
      // Postgres não tem `MAX(uuid)`.
      productId: sql<string | null>`MAX(${saleItems.productId}::text)`.as(
        "product_id",
      ),
      name: sql<string>`COALESCE(MAX(${products.name}), MAX(${saleItems.productName}))`.as(
        "name",
      ),
      qty: sql<string>`SUM(${saleItems.qty})`.as("qty"),
      soldCents: itemsSoldCentsExpression.as("sold_cents"),
      profitCents: itemsProfitCentsExpression.as("profit_cents"),
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .leftJoin(products, eq(saleItems.productId, products.id))
    .where(and(...soldScopeConditions(consultantId, bounds)))
    .groupBy(groupKey)
    .having(
      pattern === undefined
        ? undefined
        : sql`bool_or(${ilike(products.name, pattern)} OR ${ilike(saleItems.productName, pattern)})`,
    )
    .as("grouped");

  const sortExpressions: Record<ProductsReportSort, SQLWrapper> = {
    qty: grouped.qty,
    soldCents: grouped.soldCents,
    profitCents: grouped.profitCents,
    marginBps: marginBpsExpression(grouped.profitCents, grouped.soldCents),
    name: grouped.name,
  };

  const rows = await tx
    .select({
      productId: grouped.productId,
      name: grouped.name,
      qty: grouped.qty,
      soldCents: grouped.soldCents,
      profitCents: grouped.profitCents,
      marginBps: marginBpsExpression(grouped.profitCents, grouped.soldCents),
    })
    .from(grouped)
    // Desempate na ordem do painel (RF-27), fechado pela chave única do grupo.
    .orderBy(
      sortBy(sortExpressions[sort], order),
      sql`${grouped.qty} DESC`,
      sql`${grouped.soldCents} DESC`,
      sql`${grouped.name} ASC`,
      sql`${grouped.groupKey} ASC`,
    )
    .limit(limit)
    .offset(offset);

  const [totals] = await tx
    .select({
      productsCount: sql<string>`COUNT(*)`,
      qty: sql<string>`COALESCE(SUM(${grouped.qty}), 0)`,
      soldCents: sql<string>`COALESCE(SUM(${grouped.soldCents}), 0)`,
      profitCents: sql<string>`COALESCE(SUM(${grouped.profitCents}), 0)`,
      marginBps: marginBpsExpression(
        sql`SUM(${grouped.profitCents})`,
        sql`SUM(${grouped.soldCents})`,
      ),
    })
    .from(grouped);

  return {
    summary: {
      productsCount: toSafeInteger(totals?.productsCount ?? 0, "productsCount"),
      qty: toSafeInteger(totals?.qty ?? 0, "qty"),
      soldCents: toSafeInteger(totals?.soldCents ?? 0, "soldCents"),
      profitCents: toSafeInteger(totals?.profitCents ?? 0, "profitCents"),
      marginBps: toNullableSafeInteger(totals?.marginBps ?? null, "marginBps"),
    },
    data: rows.map((row) => ({
      productId: row.productId,
      name: row.name,
      qty: toSafeInteger(row.qty, "qty"),
      soldCents: toSafeInteger(row.soldCents, "soldCents"),
      profitCents: toSafeInteger(row.profitCents, "profitCents"),
      marginBps: toNullableSafeInteger(row.marginBps, "marginBps"),
    })),
  };
};

const queryClientsReport = async (
  tx: Transaction,
  consultantId: string,
  {
    bounds,
    search,
    sort,
    order,
    limit,
    offset,
  }: ReportQueryParams<ClientsReportSort>,
  { includeWhatsapp }: { includeWhatsapp: boolean },
): Promise<ClientsExportData> => {
  const scope = soldScopeConditions(consultantId, bounds);
  // Fora da exportação o dado pessoal nem sai da tabela (RF-11).
  const whatsappExpression = includeWhatsapp
    ? sql<string>`${clients.whatsapp}`
    : sql<string>`''`;

  // O INNER JOIN deixa de fora a venda sem cliente vinculada (RF-15). A busca
  // pode ir no WHERE: o nome atual é o mesmo em todas as linhas do grupo.
  const grouped = tx
    .select({
      clientId: clients.id,
      name: clients.name,
      whatsapp: whatsappExpression.as("contact_whatsapp"),
      salesCount: sql<string>`COUNT(*)`.as("sales_count"),
      soldCents: sql<string>`SUM(${sales.totalCents})`.as("sold_cents"),
      // Agregado cru volta como texto do Postgres: o decoder da coluna o
      // converte para `Date`.
      lastSoldAt: sql`MAX(${sales.soldAt})`
        .mapWith(sales.soldAt)
        .as("last_sold_at"),
    })
    .from(sales)
    .innerJoin(clients, eq(sales.clientId, clients.id))
    .where(
      and(
        ...scope,
        search === undefined
          ? undefined
          : ilike(clients.name, containsPattern(search)),
      ),
    )
    .groupBy(clients.id, clients.name)
    .as("grouped");

  const sortExpressions: Record<ClientsReportSort, SQLWrapper> = {
    soldCents: grouped.soldCents,
    salesCount: grouped.salesCount,
    avgTicketCents: avgTicketCentsExpression(
      grouped.soldCents,
      grouped.salesCount,
    ),
    lastSoldAt: grouped.lastSoldAt,
    name: grouped.name,
  };

  const rows = await tx
    .select({
      clientId: grouped.clientId,
      name: grouped.name,
      whatsapp: grouped.whatsapp,
      salesCount: grouped.salesCount,
      soldCents: grouped.soldCents,
      avgTicketCents: avgTicketCentsExpression(
        grouped.soldCents,
        grouped.salesCount,
      ),
      lastSoldAt: grouped.lastSoldAt,
    })
    .from(grouped)
    // Desempate na ordem do painel (RF-27), fechado pelo id da cliente.
    .orderBy(
      sortBy(sortExpressions[sort], order),
      sql`${grouped.soldCents} DESC`,
      sql`${grouped.salesCount} DESC`,
      sql`${grouped.name} ASC`,
      sql`${grouped.clientId} ASC`,
    )
    .limit(limit)
    .offset(offset);

  const [totals] = await tx
    .select({
      clientsCount: sql<string>`COUNT(*)`,
      salesCount: sql<string>`COALESCE(SUM(${grouped.salesCount}), 0)`,
      soldCents: sql<string>`COALESCE(SUM(${grouped.soldCents}), 0)`,
      avgTicketCents: avgTicketCentsExpression(
        sql`SUM(${grouped.soldCents})`,
        sql`SUM(${grouped.salesCount})`,
      ),
    })
    .from(grouped);

  // Só o período, nunca a busca: é o que falta para fechar com a home (RF-19).
  const [unlinked] = await tx
    .select({
      salesCount: sql<string>`COUNT(*)`,
      soldCents: sql<string>`COALESCE(SUM(${sales.totalCents}), 0)`,
    })
    .from(sales)
    .where(and(...scope, isNull(sales.clientId)));

  return {
    summary: {
      clientsCount: toSafeInteger(totals?.clientsCount ?? 0, "clientsCount"),
      salesCount: toSafeInteger(totals?.salesCount ?? 0, "salesCount"),
      soldCents: toSafeInteger(totals?.soldCents ?? 0, "soldCents"),
      avgTicketCents: toNullableSafeInteger(
        totals?.avgTicketCents ?? null,
        "avgTicketCents",
      ),
      unlinked: {
        salesCount: toSafeInteger(unlinked?.salesCount ?? 0, "salesCount"),
        soldCents: toSafeInteger(unlinked?.soldCents ?? 0, "soldCents"),
      },
    },
    data: rows.map((row) => ({
      clientId: row.clientId,
      name: row.name,
      whatsapp: row.whatsapp,
      salesCount: toSafeInteger(row.salesCount, "salesCount"),
      soldCents: toSafeInteger(row.soldCents, "soldCents"),
      // Todo grupo tem ao menos uma venda: a média nunca é NULL na linha.
      avgTicketCents: toSafeInteger(row.avgTicketCents ?? 0, "avgTicketCents"),
      lastSoldAt: row.lastSoldAt.toISOString(),
    })),
  };
};

const withoutWhatsapp = ({
  summary,
  data,
}: ClientsExportData): ClientsReportData => ({
  summary,
  data: data.map(({ whatsapp: _whatsapp, ...row }) => row),
});

const toReportStatus = (status: SaleStatus): SalesReportStatus => {
  if (status === "canceled") {
    throw new Error("Venda cancelada fora do escopo Vendido");
  }
  return status;
};

const querySalesReport = async (
  tx: Transaction,
  consultantId: string,
  {
    bounds,
    search,
    sort,
    order,
    limit,
    offset,
  }: ReportQueryParams<SalesReportSort>,
): Promise<SalesReportData> => {
  const scope = soldScopeConditions(consultantId, bounds);

  // Itens agregados por venda antes do join: uma consulta só (RF-26) e
  // `total_cents` nunca multiplicado pela quantidade de itens. Os aliases são
  // únicos porque o Drizzle os referencia sem o nome da subconsulta.
  const items = tx
    .select({
      saleId: sql<string>`${saleItems.saleId}`.as("items_sale_id"),
      qty: sql<string>`SUM(${saleItems.qty})`.as("items_qty"),
      profitCents: itemsProfitCentsExpression.as("items_profit_cents"),
    })
    .from(saleItems)
    .innerJoin(sales, eq(saleItems.saleId, sales.id))
    .where(and(...scope))
    .groupBy(saleItems.saleId)
    .as("items");

  const listed = tx
    .select({
      saleId: sales.id,
      soldAt: sales.soldAt,
      clientId: sales.clientId,
      clientName: sales.clientName,
      totalCents: sales.totalCents,
      status: sales.status,
      itemsQty: sql<string>`COALESCE(${items.qty}, 0)`.as("sale_qty"),
      profitCents: sql<string>`COALESCE(${items.profitCents}, 0)`.as(
        "sale_profit_cents",
      ),
    })
    .from(sales)
    .leftJoin(items, eq(sales.id, items.saleId))
    .where(
      and(
        ...scope,
        search === undefined
          ? undefined
          : ilike(sales.clientName, containsPattern(search)),
      ),
    )
    .as("listed");

  const sortExpressions: Record<SalesReportSort, SQLWrapper> = {
    soldAt: listed.soldAt,
    totalCents: listed.totalCents,
    profitCents: listed.profitCents,
    clientName: listed.clientName,
  };

  const rows = await tx
    .select()
    .from(listed)
    .orderBy(
      sortBy(sortExpressions[sort], order),
      sql`${listed.soldAt} DESC`,
      sql`${listed.saleId} ASC`,
    )
    .limit(limit)
    .offset(offset);

  const [totals] = await tx
    .select({
      salesCount: sql<string>`COUNT(*)`,
      soldCents: sql<string>`COALESCE(SUM(${listed.totalCents}), 0)`,
      profitCents: sql<string>`COALESCE(SUM(${listed.profitCents}), 0)`,
      avgTicketCents: avgTicketCentsExpression(
        sql`SUM(${listed.totalCents})`,
        sql`COUNT(*)`,
      ),
      marginBps: marginBpsExpression(
        sql`SUM(${listed.profitCents})`,
        sql`SUM(${listed.totalCents})`,
      ),
    })
    .from(listed);

  return {
    summary: {
      salesCount: toSafeInteger(totals?.salesCount ?? 0, "salesCount"),
      soldCents: toSafeInteger(totals?.soldCents ?? 0, "soldCents"),
      profitCents: toSafeInteger(totals?.profitCents ?? 0, "profitCents"),
      avgTicketCents: toNullableSafeInteger(
        totals?.avgTicketCents ?? null,
        "avgTicketCents",
      ),
      marginBps: toNullableSafeInteger(totals?.marginBps ?? null, "marginBps"),
    },
    data: rows.map((row) => ({
      saleId: row.saleId,
      soldAt: row.soldAt.toISOString(),
      clientId: row.clientId,
      clientName: row.clientName,
      itemsQty: toSafeInteger(row.itemsQty, "itemsQty"),
      totalCents: row.totalCents,
      profitCents: toSafeInteger(row.profitCents, "profitCents"),
      status: toReportStatus(row.status),
    })),
  };
};

export const createReportsRepository = (
  db: Database,
): ReportsRepositoryPort => {
  // Página e totais saem do mesmo snapshot: uma venda registrada ou cancelada
  // em paralelo nunca produz resposta com commits misturados (ADR-0026 item 8).
  const readSnapshot = <Result>(
    work: (tx: Transaction) => Promise<Result>,
  ): Promise<Result> =>
    db.transaction(work, {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    });

  return {
    getProductsReport: (consultantId, params) =>
      readSnapshot((tx) => queryProductsReport(tx, consultantId, params)),
    getClientsReport: async (consultantId, params) =>
      withoutWhatsapp(
        await readSnapshot((tx) =>
          queryClientsReport(tx, consultantId, params, {
            includeWhatsapp: false,
          }),
        ),
      ),
    getClientsExport: (consultantId, params) =>
      readSnapshot((tx) =>
        queryClientsReport(tx, consultantId, params, { includeWhatsapp: true }),
      ),
    getSalesReport: (consultantId, params) =>
      readSnapshot((tx) => querySalesReport(tx, consultantId, params)),
  };
};
