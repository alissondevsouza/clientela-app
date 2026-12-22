import {
  clientsReportQuerySchema,
  productsReportQuerySchema,
  salesReportQuerySchema,
} from "@clientela/shared";
import { Elysia } from "elysia";
import { createConsultantResolver } from "../../lib/route-auth";
import type { AuthService } from "../auth/auth.service";
import type { ReportsService } from "./reports.service";

const AUTHORIZATION_HEADER = "authorization";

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
    );
};
