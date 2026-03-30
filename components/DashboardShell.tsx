"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ADMIN_TOKEN_KEY, adminMe } from "@/lib/api";
import { AdminSessionProvider, type AdminSessionUser } from "@/components/AdminSession";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/users", label: "Users" },
  { href: "/payments", label: "Payments" },
  { href: "/payment-capabilities", label: "Pay capabilities", superadminOnly: true },
  { href: "/plans", label: "Plans" },
  { href: "/subscriptions", label: "Subscriptions" },
  { href: "/voice-rooms", label: "Voice rooms" },
  { href: "/referrals", label: "Referrals" },
  { href: "/audit-logs", label: "Audit log" },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [admin, setAdmin] = useState<AdminSessionUser | null>(null);

  useEffect(() => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) {
      router.replace("/login");
      return;
    }
    void adminMe().then((r) => {
      if (!r.ok || !r.admin) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        router.replace("/login");
        return;
      }
      setAdmin(r.admin as AdminSessionUser);
      setChecking(false);
    });
  }, [router]);

  const canManageCatalog = useMemo(() => {
    const role = String(admin?.role || "")
      .toLowerCase()
      .trim();
    return role === "superadmin" || role === "admin";
  }, [admin?.role]);

  const visibleNav = useMemo(
    () => nav.filter((item) => !item.superadminOnly || canManageCatalog),
    [canManageCatalog]
  );

  function logout() {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    router.replace("/login");
  }

  if (checking || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100 text-zinc-600 dark:bg-zinc-950 dark:text-zinc-400">
        Signing in…
      </div>
    );
  }

  return (
    <AdminSessionProvider admin={admin}>
      <div className="flex min-h-screen flex-col bg-zinc-100 dark:bg-zinc-950">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">GTN Admin</span>
              <span className="text-xs text-zinc-500">
                {admin.email} · <span className="font-medium text-zinc-700 dark:text-zinc-300">{admin.role}</span>
              </span>
            </div>
            <nav className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {visibleNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"))
                      ? "font-medium text-blue-600 dark:text-blue-400"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Log out
          </button>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </AdminSessionProvider>
  );
}
