"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminGetJson, type AdminListMeta } from "@/lib/api";
import { ListPagination } from "@/components/ListPagination";
import { ListEmpty } from "@/components/ListEmpty";

type SubRow = {
  id: string;
  userId: number;
  planId: string;
  paymentId: string | null;
  startTime: string;
  expiryTime: string | null;
  status: string;
  plan: { id: string; name: string; price: number } | null;
  payment: { id: string; status: string; provider: string } | null;
};

function SubscriptionsInner() {
  const sp = useSearchParams();
  const userId = sp.get("userId") || "";
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<SubRow[]>([]);
  const [meta, setMeta] = useState<AdminListMeta | null>(null);

  useEffect(() => {
    if (!userId.trim()) {
      setData([]);
      setMeta(null);
      setError("");
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    qs.set("userId", userId.trim());
    qs.set("page", String(page));
    qs.set("limit", "20");
    adminGetJson<{ data: SubRow[] } & AdminListMeta>(`/subscriptions?${qs}`)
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
  }, [userId, page]);

  function buildHref(nextPage: number) {
    const qs = new URLSearchParams();
    qs.set("userId", userId.trim());
    qs.set("page", String(nextPage));
    return `/subscriptions?${qs}`;
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Subscriptions</h1>
      <p className="mt-1 text-sm text-zinc-500">Requires app user id (internal numeric id, not subscriber id).</p>
      <form className="mt-4 flex flex-wrap gap-2" action="/subscriptions" method="get">
        <input type="hidden" name="page" value="1" />
        <input
          name="userId"
          defaultValue={userId}
          placeholder="userId"
          className="min-w-[200px] rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
        />
        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          Load
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-4 text-zinc-500">Loading…</p> : null}

      {!userId.trim() && !loading ? (
        <p className="mt-4 text-sm text-zinc-500">Enter a user id or open from a user detail page.</p>
      ) : null}

      {!loading && userId.trim() && !error && data.length === 0 ? (
        <ListEmpty message="No subscriptions for this user." />
      ) : null}

      {!loading && userId.trim() && !error && data.length > 0 ? (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-3 py-2 font-semibold">ID</th>
                  <th className="px-3 py-2 font-semibold">Plan</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Start</th>
                  <th className="px-3 py-2 font-semibold">Expiry</th>
                  <th className="px-3 py-2 font-semibold">Payment</th>
                </tr>
              </thead>
              <tbody>
                {data.map((s) => (
                  <tr key={s.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="max-w-[100px] truncate px-3 py-2 font-mono text-xs">{s.id}</td>
                    <td className="px-3 py-2">{s.plan?.name ?? s.planId}</td>
                    <td className="px-3 py-2">{s.status}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs">{s.startTime.slice(0, 19)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs">{s.expiryTime ? s.expiryTime.slice(0, 19) : "—"}</td>
                    <td className="px-3 py-2">
                      {s.paymentId ? (
                        <Link href={`/payments/${s.paymentId}`} className="text-blue-600 hover:underline dark:text-blue-400">
                          {s.payment?.status ?? s.paymentId.slice(0, 8)}…
                        </Link>
                      ) : (
                        "—"
                      )}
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

export default function SubscriptionsPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <SubscriptionsInner />
    </Suspense>
  );
}
