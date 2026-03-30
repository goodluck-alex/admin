"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminGetJson } from "@/lib/api";

type OverviewPayload = {
  users: { total: number; newLast7Days: number };
  payments: { pending: number; failedLast24Hours: number; succeededLast7Days: number };
  voiceRooms: { active: number };
  audit: { entriesLast24Hours: number };
};

export function DashboardKpis() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<OverviewPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    adminGetJson<{ data: OverviewPayload }>("/overview")
      .then((r) => {
        if (!cancelled) setData(r.data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load KPIs");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="mt-6 text-sm text-zinc-500">Loading metrics…</p>;
  }
  if (error) {
    return <p className="mt-6 text-sm text-red-600">{error}</p>;
  }
  if (!data) return null;

  const cards: { label: string; value: string | number; hint?: string; href?: string }[] = [
    { label: "Users (total)", value: data.users.total, href: "/users" },
    { label: "New users (7d)", value: data.users.newLast7Days, href: "/users" },
    { label: "Payments pending", value: data.payments.pending, href: "/payments?status=pending" },
    { label: "Payment failures (24h)", value: data.payments.failedLast24Hours, href: "/payments?status=failed" },
    { label: "Succeeded payments (7d)", value: data.payments.succeededLast7Days, href: "/payments?status=succeeded" },
    { label: "Active voice rooms", value: data.voiceRooms.active, href: "/voice-rooms" },
    { label: "Admin audit (24h)", value: data.audit.entriesLast24Hours, href: "/audit-logs" },
  ];

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => {
        const inner = (
          <>
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{c.value}</p>
          </>
        );
        return (
          <div
            key={c.label}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            {c.href ? (
              <Link href={c.href} className="block transition hover:opacity-90">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </div>
        );
      })}
    </div>
  );
}
