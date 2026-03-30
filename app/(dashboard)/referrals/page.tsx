"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { adminGetJson, adminPatchJson, adminPostJson, type AdminListMeta } from "@/lib/api";
import { ListPagination } from "@/components/ListPagination";
import { ListEmpty } from "@/components/ListEmpty";

type RefRow = {
  id: number;
  status: string;
  referredName: string;
  createdAt: string;
  referrer: { id: number; subscriberId: number; name: string; phone: string | null };
  referredUser: { id: number; subscriberId: number; name: string; phone: string | null } | null;
};

function ReferralsInner() {
  const sp = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const status = sp.get("status") || "";
  const refSubscriberId = sp.get("refSubscriberId") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<RefRow[]>([]);
  const [meta, setMeta] = useState<AdminListMeta | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("limit", "20");
    if (status) qs.set("status", status);
    if (refSubscriberId) qs.set("refSubscriberId", refSubscriberId);
    return adminGetJson<{ data: RefRow[] } & AdminListMeta>(`/referrals?${qs}`)
      .then((res) => {
        setData(res.data);
        setMeta({ page: res.page, limit: res.limit, total: res.total, totalPages: res.totalPages });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [page, status, refSubscriberId, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  function buildHref(nextPage: number) {
    const qs = new URLSearchParams();
    qs.set("page", String(nextPage));
    if (status) qs.set("status", status);
    if (refSubscriberId) qs.set("refSubscriberId", refSubscriberId);
    return `/referrals?${qs}`;
  }

  async function onCompleteReward(id: number) {
    if (!window.confirm("Complete this referral and credit the referrer? (verified only)")) return;
    setBusyId(id);
    try {
      await adminPostJson(`/referrals/${id}/complete-reward`, {});
      setReloadKey((k) => k + 1);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusyId(null);
    }
  }

  async function onCancel(id: number) {
    if (!window.confirm("Cancel this referral? Cannot cancel completed referrals.")) return;
    setBusyId(id);
    try {
      await adminPatchJson(`/referrals/${id}`, { status: "cancelled" });
      setReloadKey((k) => k + 1);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Referrals</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Complete reward = verified → completed + referrer minutes. Cancel = non-completed only (audited).
      </p>
      <form className="mt-4 flex flex-wrap gap-2" action="/referrals" method="get">
        <input type="hidden" name="page" value="1" />
        <input
          name="status"
          defaultValue={status}
          placeholder="status filter"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
        />
        <input
          name="refSubscriberId"
          defaultValue={refSubscriberId}
          placeholder="referrer subscriber id"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
        />
        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          Apply
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-4 text-zinc-500">Loading…</p> : null}

      {!loading && !error && data.length === 0 ? <ListEmpty message="No referrals match these filters." /> : null}

      {!loading && !error && data.length > 0 ? (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-3 py-2 font-semibold">ID</th>
                  <th className="px-3 py-2 font-semibold">Referrer</th>
                  <th className="px-3 py-2 font-semibold">Referred</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Created</th>
                  <th className="px-3 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-3 py-2">{r.id}</td>
                    <td className="px-3 py-2">
                      {r.referrer.name}{" "}
                      <span className="text-zinc-500">(sub {r.referrer.subscriberId})</span>
                    </td>
                    <td className="px-3 py-2">
                      {r.referredUser ? (
                        <>
                          {r.referredUser.name}{" "}
                          <span className="text-zinc-500">(sub {r.referredUser.subscriberId})</span>
                        </>
                      ) : (
                        <span className="text-zinc-500">{r.referredName}</span>
                      )}
                    </td>
                    <td className="px-3 py-2">{r.status}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-600">{r.createdAt.slice(0, 19)}</td>
                    <td className="space-y-1 px-3 py-2">
                      {r.status === "verified" ? (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void onCompleteReward(r.id)}
                          className="block w-full rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Complete + reward
                        </button>
                      ) : null}
                      {r.status !== "completed" && r.status !== "cancelled" ? (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void onCancel(r.id)}
                          className="block w-full rounded border border-zinc-400 px-2 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          Cancel
                        </button>
                      ) : null}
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

export default function ReferralsPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <ReferralsInner />
    </Suspense>
  );
}
