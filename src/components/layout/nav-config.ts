import {
  LayoutDashboard,
  Building2,
  ShoppingBag,
  Users,
  ReceiptIndianRupee,
  IndianRupee,
  CreditCard,
  Boxes,
  Wallet,
  BookUser,
  FileSpreadsheet,
  TrendingUp,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  phase?: string;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Suppliers / Companies", href: "/suppliers", icon: Building2 },
  { label: "Purchases (Inward)", href: "/purchases", icon: ShoppingBag },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Sales / Transactions", href: "/sales", icon: ReceiptIndianRupee },
  { label: "Daily Purchase Rate", href: "/daily-rates", icon: IndianRupee },
  { label: "Payments / Collection", href: "/payments", icon: CreditCard },
  { label: "Inventory / Stock", href: "/inventory", icon: Boxes },
  { label: "Expenses", href: "/expenses", icon: Wallet },
  { label: "Customer Ledger", href: "/customer-ledger", icon: BookUser },
  { label: "Supplier Ledger", href: "/supplier-ledger", icon: FileSpreadsheet },
  { label: "Profit & Loss (P&L)", href: "/profit-loss", icon: TrendingUp },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const BOTTOM_NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Purchases", href: "/purchases", icon: ShoppingBag },
  { label: "Sales", href: "/sales", icon: ReceiptIndianRupee },
  { label: "Ledgers", href: "/customer-ledger", icon: BookUser },
];
