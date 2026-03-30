"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

export type AdminSessionUser = {
  id: number;
  email: string;
  name: string | null;
  role: string;
};

type Ctx = {
  admin: AdminSessionUser;
  /** Catalog edits + payment rails (legacy `admin` role counts as superadmin). */
  canManageCatalog: boolean;
};

const AdminSessionContext = createContext<Ctx | null>(null);

export function isSuperadminRole(role: string | undefined | null): boolean {
  const r = String(role || "")
    .toLowerCase()
    .trim();
  return r === "superadmin" || r === "admin";
}

export function AdminSessionProvider({ admin, children }: { admin: AdminSessionUser; children: ReactNode }) {
  const value = useMemo<Ctx>(
    () => ({
      admin,
      canManageCatalog: isSuperadminRole(admin.role),
    }),
    [admin]
  );
  return <AdminSessionContext.Provider value={value}>{children}</AdminSessionContext.Provider>;
}

export function useAdminSession(): Ctx {
  const v = useContext(AdminSessionContext);
  if (!v) throw new Error("useAdminSession must be used inside AdminSessionProvider");
  return v;
}
