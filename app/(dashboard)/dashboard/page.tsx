"use client";

import Link from "next/link";
import { DashboardKpis } from "@/components/DashboardKpis";
import { useAdminSession } from "@/components/AdminSession";

const links: { href: string; label: string; hint: string; superadminOnly?: boolean }[] = [
  { href: "/users", label: "Users", hint: "Search by subscriber id, phone, email" },
  { href: "/payments", label: "Payments", hint: "Filter by status, provider, dates" },
  { href: "/plans", label: "Plans", hint: "All plans including inactive (edits: superadmin only)" },
  { href: "/subscriptions", label: "Subscriptions", hint: "Requires userId query" },
  { href: "/voice-rooms", label: "Voice rooms", hint: "Paginated list with host" },
  { href: "/referrals", label: "Referrals", hint: "Optional status / referrer subscriber id" },
  {
    href: "/payment-capabilities",
    label: "Payment capabilities",
    hint: "Enable/disable provider rows; note env overrides for crypto/card",
    superadminOnly: true,
  },
  {
    href: "/audit-logs",
    label: "Audit log",
    hint: "All admin write actions; filter by entity / id",
  },
];

export default function DashboardHomePage() {
  const { canManageCatalog } = useAdminSession();
  const visible = links.filter((l) => !l.superadminOnly || canManageCatalog);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Overview</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Live KPIs below. Support staff can run user / payment / referral / room actions; superadmins also manage plans
        and payment capabilities. All writes are audited.
      </p>
      <DashboardKpis />
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {visible.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="block rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-blue-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-blue-700"
            >
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{l.label}</span>
              <p className="mt-1 text-sm text-zinc-500">{l.hint}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
