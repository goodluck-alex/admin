"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminGetJson, type AdminListMeta } from "@/lib/api";
import { ListPagination } from "@/components/ListPagination";
import { ListEmpty } from "@/components/ListEmpty";

type PaymentRow = {
  id: string;
  userId: number;
  planId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  provider: string;
  status: string;
  createdAt: string;
};

function PaymentsListInner() {
  const sp = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const status = sp.get("status") || "";
  const provider = sp.get("provider") || "";
  const from = sp.get("from") || "";
  const to = sp.get("to") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<PaymentRow[]>([]);
  const [meta, setMeta] = useState<AdminListMeta | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("limit", "20");
    if (status) qs.set("status", status);
    if (provider) qs.set("provider", provider);
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    adminGetJson<{ data: PaymentRow[] } & AdminListMeta>(`/payments?${qs}`)
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setMeta({ page: res.page, limit: res.limit, total: res.total, totalPages: res.totalPages });
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, status, provider, from, to]);

  function buildHref(nextPage: number) {
    const qs = new URLSearchParams();
    qs.set("page", String(nextPage));
    if (status) qs.set("status", status);
    if (provider) qs.set("provider", provider);
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    return `/payments?${qs}`;
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Payments</h1>
      <form className="mt-4 grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50 sm:grid-cols-2 lg:grid-cols-3" action="/payments" method="get">
        <input type="hidden" name="page" value="1" />
        <label className="text-sm">
          <span className="text-zinc-500">Status</span>
          <input
            name="status"
            defaultValue={status}
            placeholder="e.g. succeeded"
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">Provider</span>
          <input
            name="provider"
            defaultValue={provider}
            placeholder="e.g. MTN"
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">From (ISO date)</span>
          <input
            name="from"
            type="date"
            defaultValue={from}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">To</span>
          <input
            name="to"
            type="date"
            defaultValue={to}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
          />
        </label>
        <div className="flex items-end">
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Apply filters
          </button>
        </div>
      </form>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-4 text-zinc-500">Loading…</p> : null}

      {!loading && !error && data.length === 0 ? <ListEmpty /> : null}

      {!loading && !error && data.length > 0 ? (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-3 py-2 font-semibold">ID</th>
                  <th className="px-3 py-2 font-semibold">User</th>
                  <th className="px-3 py-2 font-semibold">Plan</th>
                  <th className="px-3 py-2 font-semibold">Amount</th>
                  <th className="px-3 py-2 font-semibold">Method</th>
                  <th className="px-3 py-2 font-semibold">Provider</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Created</th>
                  <th className="px-3 py-2 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="max-w-[120px] truncate px-3 py-2 font-mono text-xs">{p.id}</td>
                    <td className="px-3 py-2">{p.userId}</td>
                    <td className="px-3 py-2">{p.planId}</td>
                    <td className="px-3 py-2">
                      {p.amount} {p.currency}
                    </td>
                    <td className="px-3 py-2">{p.paymentMethod}</td>
                    <td className="px-3 py-2">{p.provider}</td>
                    <td className="px-3 py-2">{p.status}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-600">{p.createdAt.slice(0, 19)}</td>
                    <td className="px-3 py-2">
                      <Link href={`/payments/${p.id}`} className="text-blue-600 hover:underline dark:text-blue-400">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta ? <ListPagination page={meta.page} totalPages={meta.totalPages} buildHref={buildHref} /> : null}
        </>
      ) : null}
    </div>
  );
}

export default function PaymentsListPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <PaymentsListInner />
    </Suspense>
  );
}
