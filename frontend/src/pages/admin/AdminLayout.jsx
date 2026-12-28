import { Route, Routes, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../lib/auth";
import { ErrorState } from "../../components/ui";
import { Tickets } from "../Services";
import { RequestQueue } from "./RequestQueue";
import ResourcePage from "./ResourcePage";
import { Deliveries, Inventory, Orders, Pos } from "./Operations";
import { AuditLog, Dashboard, EmailLog, Refunds, Reports, Settings as SettingsPage, Users as UsersPage, WalletTransactions } from "./Management";
import { HealthCheck } from "./HealthCheck";
import StyleGuide from "./StyleGuide";
import Shell from "../dashboard/Shell";
import { STAFF_MENU } from "../dashboard/menus";

/** Dashboard pages and the permission each one needs on the client. The server checks again. */
const PAGES = [
  ["", null, null, Dashboard],
  ["health", ["ROLE_MANAGE"], "any", HealthCheck],
  ["orders", ["ORDER_MANAGE"], "any", Orders],
  ["pos", ["ORDER_MANAGE", "PAYMENT_RECORD"], "all", Pos],
  ["inventory", ["STOCK_IN", "STOCK_OUT", "PRODUCT_READ"], "any", Inventory],
  ["deliveries", ["DELIVERY_ASSIGN"], "any", Deliveries],
  ["requests", ["SERVICE_REQUEST_HANDLE"], "any", RequestQueue],
  ["tickets", ["SUPPORT_HANDLE"], "any", Tickets],
  ["refunds", ["REFUND_APPROVE", "FINANCE_READ"], "any", Refunds],
  ["reports", ["REPORT_EXPORT", "FINANCE_READ"], "any", Reports],
  ["users", ["USER_MANAGE", "ROLE_MANAGE"], "any", UsersPage],
  ["settings", ["SYSTEM_SETTINGS_MANAGE"], "any", SettingsPage],
  ["style-guide", null, null, StyleGuide],
  ["audit", ["ROLE_MANAGE", "AUDIT_LOG_READ"], "all", AuditLog],
  ["email-log", ["ROLE_MANAGE"], "any", EmailLog],
  ["wallet-transactions", ["WALLET_VIEW"], "any", WalletTransactions],
];

export default function AdminLayout() {
  const { can } = useAuth();
  const location = useLocation();
  const allowed = (perms, mode) => !perms || (mode === "all" ? perms.every(can) : perms.some(can));

  return (
    <Shell menu={STAFF_MENU} kind="staff" badge="Admin">
      <motion.div key={location.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}>
        <Routes>
          {PAGES.map(([path, perms, mode, Page]) => (
            <Route key={path} path={path || "/"} element={allowed(perms, mode) ? <Page /> : <ErrorState message="You do not have permission to view this page." />} />
          ))}
          <Route path="manage/:name" element={<ResourcePage />} />
          <Route path="*" element={<ErrorState message="Page not found." />} />
        </Routes>
      </motion.div>
    </Shell>
  );
}
