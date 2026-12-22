// Download da planilha de Produtos (RF-17). Route Handler não passa pelo layout do
// CRM: a sessão é conferida aqui e validada pela API (RF-19). Ler o cookie torna
// a rota dinâmica.

import { appLocalDateIso } from "@clientela/shared";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { loadWebEnv } from "@/lib/env";
import { handleReportExport, reportExportResponse } from "@/lib/reports-export";

export async function GET(request: Request): Promise<Response> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const result = await handleReportExport("products", request, {
    fetchImpl: fetch,
    apiUrl: loadWebEnv().API_URL,
    token,
    todayIso: appLocalDateIso(new Date().toISOString()),
  });
  return reportExportResponse(result);
}
