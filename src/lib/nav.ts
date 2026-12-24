import type { Role } from "./types";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  roles: Role[];
  /** Shorter label for the phone bottom bar. */
  short?: string;
}

const ALL: Role[] = ["admin", "project_lead", "labor", "inventory_manager"];

export const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard", roles: ALL },
  { href: "/catalog", label: "Request tool", short: "Request", icon: "Search", roles: ALL },
  { href: "/scanner", label: "Scanner", icon: "ScanLine", roles: ALL },
  { href: "/my-tools", label: "My tools", icon: "Wrench", roles: ALL },
  { href: "/requests", label: "Requests and approvals", short: "Approvals", icon: "ClipboardCheck", roles: ALL },
  { href: "/pick-tickets", label: "Pick tickets", icon: "PackageCheck", roles: ["admin", "inventory_manager", "project_lead"] },
  { href: "/transfers", label: "Transfers", icon: "ArrowLeftRight", roles: ALL },
  { href: "/projects", label: "Projects", icon: "Building2", roles: ALL },
  { href: "/people", label: "People", icon: "HardHat", roles: ["admin", "inventory_manager", "project_lead"] },
  { href: "/inventory", label: "Inventory", icon: "Boxes", roles: ["admin", "inventory_manager", "project_lead"] },
  { href: "/labels", label: "Barcode labels", short: "Labels", icon: "Barcode", roles: ["admin", "inventory_manager", "project_lead"] },
  { href: "/reports", label: "Reports", icon: "BarChart3", roles: ["admin", "inventory_manager", "project_lead"] },
  { href: "/audit", label: "Audit log", short: "Audit", icon: "History", roles: ["admin", "inventory_manager", "project_lead"] },
  { href: "/notifications", label: "Notifications", short: "Alerts", icon: "Bell", roles: ALL },
  { href: "/users", label: "Users and roles", short: "Users", icon: "Users", roles: ["admin"] },
  { href: "/settings", label: "Settings", icon: "Settings", roles: ALL },
];

export function navFor(role: Role) {
  return NAV.filter((n) => n.roles.includes(role));
}
