import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  ChartColumn,
  ClipboardList,
  Home,
  Package,
  ShoppingBag,
  UserPlus,
  Users,
} from "lucide-react";
import { REPORTS_PATH } from "../../lib/reports-links";

export type CrmNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  // A barra inferior não comporta um oitavo item em 375px.
  mobile: boolean;
};

const CRM_ROOT_HREF = "/crm";

export const CRM_NAV_ITEMS: readonly CrmNavItem[] = [
  { href: CRM_ROOT_HREF, label: "Início", icon: Home, mobile: true },
  { href: "/crm/clients", label: "Clientes", icon: Users, mobile: true },
  { href: "/crm/leads", label: "Leads", icon: UserPlus, mobile: true },
  {
    href: "/crm/appointments",
    label: "Agenda",
    icon: CalendarDays,
    mobile: true,
  },
  { href: "/crm/products", label: "Produtos", icon: Package, mobile: true },
  { href: "/crm/sales", label: "Vendas", icon: ShoppingBag, mobile: true },
  { href: "/crm/orders", label: "Pedidos", icon: ClipboardList, mobile: true },
  {
    href: REPORTS_PATH,
    label: "Relatórios",
    icon: ChartColumn,
    mobile: false,
  },
];

export const CRM_MOBILE_NAV_ITEMS: readonly CrmNavItem[] = CRM_NAV_ITEMS.filter(
  (item) => item.mobile,
);

const stripTrailingSlashes = (pathname: string): string => {
  const stripped = pathname.replace(/\/+$/, "");
  return stripped === "" ? "/" : stripped;
};

export const isNavItemActive = (pathname: string, href: string): boolean => {
  const normalizedPathname = stripTrailingSlashes(pathname);

  if (href === CRM_ROOT_HREF) {
    return normalizedPathname === CRM_ROOT_HREF;
  }

  return (
    normalizedPathname === href || normalizedPathname.startsWith(`${href}/`)
  );
};
