import Shell from "./Shell";
import { CUSTOMER_MENU } from "./menus";
import { Account } from "../Account";

/** Customer dashboard: sidebar, top bar and account content. No landing navbar or footer. */
export default function CustomerDashboard() {
  return (
    <Shell menu={CUSTOMER_MENU} kind="customer" badge="Customer">
      <Account />
    </Shell>
  );
}
