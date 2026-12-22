import {
  clientsReportExportQuerySchema,
  clientsReportQuerySchema,
  productsReportExportQuerySchema,
  productsReportQuerySchema,
  salesReportExportQuerySchema,
  salesReportQuerySchema,
} from "@clientela/shared";
import { Elysia } from "elysia";
import { createConsultantResolver } from "../../lib/route-auth";
import type { AuthService } from "../auth/auth.service";
import type { ReportExportFile, ReportsService } from "./reports.service";

const AUTHORIZATION_HEADER = "authorization";
const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const toDownloadResponse = ({
  filename,
  content,
}: ReportExportFile): Response =>
  new Response(content, {
    headers: {
      "Content-Type": XLSX_CONTENT_TYPE,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });

export type ReportsRoutesDeps = {
  service: ReportsService;
  authService: AuthService;
};

// O `consultantId` sai sempre do token da sessão, nunca da query (RF-01).
export const createReportsRoutes = ({
  service,
  authService,
}: ReportsRoutesDeps) => {
  const resolveConsultantId = createConsultantResolver(authService);

  return new Elysia()
    .get(
      "/reports/products",
      async ({ request, query }) => {
        const consultantId = await resolveConsultantId(
          request.headers.get(AUTHORIZATION_HEADER),
        );
        return service.getProductsReport(consultantId, query);
      },
      { query: productsReportQuerySchema },
    )
    .get(
      "/reports/clients",
      async ({ request, query }) => {
        const consultantId = await resolveConsultantId(
          request.headers.get(AUTHORIZATION_HEADER),
        );
        return service.getClientsReport(consultantId, query);
      },
      { query: clientsReportQuerySchema },
    )
    .get(
      "/reports/sales",
      async ({ request, query }) => {
        const consultantId = await resolveConsultantId(
          request.headers.get(AUTHORIZATION_HEADER),
        );
        return service.getSalesReport(consultantId, query);
      },
      { query: salesReportQuerySchema },
    )
    .get(
      "/reports/products/export",
      async ({ request, query }) => {
        const consultantId = await resolveConsultantId(
          request.headers.get(AUTHORIZATION_HEADER),
        );
        return toDownloadResponse(
          await service.exportProductsReport(consultantId, query),
        );
      },
      { query: productsReportExportQuerySchema },
    )
    .get(
      "/reports/clients/export",
      async ({ request, query }) => {
        const consultantId = await resolveConsultantId(
          request.headers.get(AUTHORIZATION_HEADER),
        );
        return toDownloadResponse(
          await service.exportClientsReport(consultantId, query),
        );
      },
      { query: clientsReportExportQuerySchema },
    )
    .get(
      "/reports/sales/export",
      async ({ request, query }) => {
        const consultantId = await resolveConsultantId(
          request.headers.get(AUTHORIZATION_HEADER),
        );
        return toDownloadResponse(
          await service.exportSalesReport(consultantId, query),
        );
      },
      { query: salesReportExportQuerySchema },
    );
};
