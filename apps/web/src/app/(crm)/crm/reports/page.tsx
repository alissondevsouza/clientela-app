import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  clientsReportHref,
  productsReportHref,
  salesReportHref,
} from "@/lib/reports-links";

const PAGE_TITLE = "Relatórios";

const REPORTS = [
  {
    title: "Produtos",
    description: "Quantidade vendida, lucro e margem de cada produto.",
    href: productsReportHref(),
  },
  {
    title: "Clientes",
    description: "Quem mais compra, ticket médio e última compra.",
    href: clientsReportHref(),
  },
  {
    title: "Vendas",
    description: "Cada venda do período, com total e lucro.",
    href: salesReportHref(),
  },
] as const;

export const metadata: Metadata = {
  title: PAGE_TITLE,
};

export default function CrmReportsPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">{PAGE_TITLE}</h1>
      <ul className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
        {REPORTS.map((report) => (
          <li key={report.href}>
            <Link
              href={report.href}
              className="block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Card className="h-full transition-colors hover:bg-muted/40">
                <CardHeader>
                  <CardTitle>{report.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  {report.description}
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
