import {
  Activity, BarChart3, Bell, Boxes, CalendarCheck, ClipboardList, CreditCard, FileSearch, FileText, Heart,
  LayoutDashboard, Mail, MapPin, Megaphone, MessageSquare, Package, Palette, Receipt, RefreshCw, Settings, ShieldCheck,
  ShoppingBag, Sparkles, Star, Store, Ticket, Truck, User, Users, Wallet, Warehouse, Wrench,
} from "lucide-react";

/**
 * Sidebar menus per area. Every item lists the server permissions it needs.
 * The sidebar hides items a role cannot use, and the server blocks the API too.
 * Items with `children` open a submenu, so the sidebar stays short and never scrolls.
 */

/** Staff menu: 9 top-level entries. Catalog, Sales, Content, Support, Reports and Settings hold submenus. */
export const STAFF_MENU = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/health", label: "Platform health", icon: Activity, perms: ["ROLE_MANAGE"] },
  { to: "/admin/users", label: "Users and roles", icon: Users, perms: ["USER_MANAGE", "ROLE_MANAGE"] },
  { label: "Catalog", icon: Package, children: [
    { to: "/admin/manage/products", label: "Products", icon: Package, perms: ["PRODUCT_READ"] },
    { to: "/admin/manage/categories", label: "Categories", icon: Boxes, perms: ["PRODUCT_UPDATE"] },
    { to: "/admin/manage/brands", label: "Brands", icon: Star, perms: ["PRODUCT_UPDATE"] },
    { to: "/admin/manage/digital-services", label: "Services", icon: Wrench, perms: ["CONTENT_MANAGE"] },
    { to: "/admin/inventory", label: "Inventory", icon: Warehouse, perms: ["STOCK_IN", "STOCK_OUT", "PRODUCT_READ"] },
    { to: "/admin/manage/suppliers", label: "Suppliers", icon: Users, perms: ["SUPPLIER_MANAGE"] },
    { to: "/admin/manage/purchases", label: "Purchase orders", icon: Receipt, perms: ["SUPPLIER_MANAGE"] },
    { to: "/admin/manage/warehouses", label: "Warehouses", icon: Warehouse, perms: ["STOCK_TRANSFER_APPROVE"] },
  ] },
  { label: "Sales", icon: ShoppingBag, children: [
    { to: "/admin/orders", label: "Orders", icon: ShoppingBag, perms: ["ORDER_MANAGE"] },
    { to: "/admin/manage/bookings", label: "Bookings", icon: CalendarCheck, perms: ["BOOKING_HANDLE"] },
    { to: "/admin/pos", label: "Counter sale", icon: Store, all: ["ORDER_MANAGE", "PAYMENT_RECORD"] },
    { to: "/admin/deliveries", label: "Deliveries", icon: Truck, perms: ["DELIVERY_ASSIGN"] },
    { to: "/admin/manage/delivery-zones", label: "Delivery zones", icon: MapPin, perms: ["DELIVERY_ASSIGN"] },
    { to: "/admin/refunds", label: "Refunds", icon: RefreshCw, perms: ["REFUND_APPROVE", "FINANCE_READ"] },
    { to: "/admin/manage/promotions", label: "Promo codes", icon: Ticket, perms: ["PROMOTION_MANAGE"] },
    { to: "/admin/manage/advertisements", label: "Banners and ads", icon: Megaphone, perms: ["ADVERTISEMENT_MANAGE"] },
  ] },
  { label: "Content", icon: FileText, children: [
    { to: "/admin/manage/content", label: "Landing page content", icon: FileText, perms: ["CONTENT_MANAGE"] },
    { to: "/admin/manage/stories", label: "Stories", icon: Sparkles, perms: ["CONTENT_MANAGE"] },
  ] },
  { label: "Support", icon: MessageSquare, children: [
    { to: "/admin/requests", label: "Service requests", icon: ClipboardList, perms: ["SERVICE_REQUEST_HANDLE"] },
    { to: "/admin/tickets", label: "Support tickets", icon: Ticket, perms: ["SUPPORT_HANDLE"] },
    { to: "/admin/manage/repairs", label: "Repair jobs", icon: Wrench, perms: ["SUPPORT_HANDLE"] },
    { to: "/admin/manage/warranties", label: "Warranties", icon: ShieldCheck, perms: ["SUPPORT_HANDLE"] },
  ] },
  { label: "Reports", icon: BarChart3, children: [
    { to: "/admin/reports", label: "Reports", icon: BarChart3, perms: ["REPORT_EXPORT", "FINANCE_READ"] },
    { to: "/admin/wallet-transactions", label: "Wallet transactions", icon: Wallet, perms: ["WALLET_VIEW"] },
    { to: "/admin/manage/expenses", label: "Expenses", icon: CreditCard, perms: ["EXPENSE_MANAGE"] },
  ] },
  { label: "Settings", icon: Settings, children: [
    { to: "/admin/settings", label: "Settings", icon: Settings, perms: ["SYSTEM_SETTINGS_MANAGE"] },
    { to: "/admin/style-guide", label: "Style guide", icon: Palette },
    { to: "/admin/audit", label: "Audit log", icon: FileSearch, all: ["ROLE_MANAGE", "AUDIT_LOG_READ"] },
    { to: "/admin/email-log", label: "Email log", icon: Mail, perms: ["ROLE_MANAGE"] },
  ] },
];

/** Delivery rider menu: one page with active jobs and history. */
export const DELIVERY_MENU = [
  { to: "/delivery", label: "My deliveries", icon: Truck },
];

/** Customer dashboard menu. Rewards is hidden until a real rewards module exists. */
export const CUSTOMER_MENU = [
  { to: "/account", label: "Overview", icon: LayoutDashboard },
  { to: "/account?tab=orders", tab: "orders", label: "Orders", icon: Package },
  { to: "/account?tab=payments", tab: "payments", label: "Payments", icon: CreditCard },
  { to: "/account?tab=wallet", tab: "wallet", label: "Wallet", icon: Wallet },
  { to: "/account?tab=addresses", tab: "addresses", label: "Addresses", icon: MapPin },
  { to: "/account?tab=bookings", tab: "bookings", label: "Bookings", icon: CalendarCheck },
  { to: "/account?tab=requests", tab: "requests", label: "Service requests", icon: Sparkles },
  { to: "/account?tab=favorites", tab: "favorites", label: "Favorites", icon: Heart },
  { to: "/account?tab=support", tab: "support", label: "Messages", icon: MessageSquare },
  { to: "/account?tab=notifications", tab: "notifications", label: "Notifications", icon: Bell },
  { to: "/account?tab=profile", tab: "profile", label: "Profile", icon: User },
];

