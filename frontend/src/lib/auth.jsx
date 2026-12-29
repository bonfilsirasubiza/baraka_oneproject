import { createContext, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, useLocation } from "react-router-dom";
import { http, refreshSession, setExpiredHandler, setToken } from "./api";
import { Loading, ErrorState } from "../components/ui";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Where a signed-in user lands: Admin and Super Admin go to the admin dashboard, customers go to their account. */
export function dashboardPath(user) {
  const perms = user?.permissions ?? [];
  if (perms.length === 0) return "/account";
  // Delivery riders only have delivery permissions: send them to their jobs page.
  if (perms.includes("DELIVERY_EXECUTE") && perms.every((p) => p === "DELIVERY_EXECUTE" || p === "DELIVERY_VIEW")) return "/delivery";
  return "/admin";
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ready: false, user: null });
  const client = useQueryClient();

  useEffect(() => {
    setExpiredHandler(() => setState({ ready: true, user: null }));
    refreshSession().then((s) => setState({ ready: true, user: s.user })).catch(() => setState({ ready: true, user: null }));
  }, []);

  const value = {
    ...state,
    can: (p) => !!state.user?.permissions.includes(p),
    canAny: (ps) => !ps || ps.some((p) => !!state.user?.permissions.includes(p)),
    isStaff: (state.user?.permissions.length ?? 0) > 0,
    isSuperAdmin: !!state.user?.permissions.includes("ROLE_MANAGE"),
    async login(email, password) {
      const { data } = await http.post("/auth/login", { email, password }).then((r) => r.data);
      setToken(data.accessToken);
      client.clear();
      setState({ ready: true, user: data.user });
      return data.user;
    },
    async logout() {
      await http.post("/auth/logout").catch(() => {});
      setToken(null);
      client.clear();
      setState({ ready: true, user: null });
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * UX guard only: the server checks every request itself.
 * Route-level role guard: blocks by login, any-of permissions, or staff flag.
 */
export function Protected({ permission, permissions, staff, children }) {
  const { ready, user, can, canAny, isStaff } = useAuth();
  const location = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  const ok = (permission ? can(permission) : true) && (permissions ? canAny(permissions) : true) && (staff ? isStaff : true);
  if (!ok) return <ErrorState message="You do not have permission to view this page." />;
  return children;
}
