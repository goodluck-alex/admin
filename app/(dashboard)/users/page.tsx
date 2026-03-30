"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminGetJson, type AdminListMeta } from "@/lib/api";
import { ListPagination } from "@/components/ListPagination";
import { ListEmpty } from "@/components/ListEmpty";

type UserRow = {
  id: number;
  subscriberId: number;
  name: string;
  email: string | null;
  phone: string | null;
  currentPlanId: string | null;
  freeMinutes: number;
  createdAt: string;
};

function UsersListInner() {
  const sp = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const q = sp.get("q") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<UserRow[]>([]);
  const [meta, setMeta] = useState<AdminListMeta | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("limit", "20");
    if (q) qs.set("q", q);
    adminGetJson<{ ok: boolean; data: UserRow[] } & AdminListMeta>(`/users?${qs}`)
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
  }, [page, q]);

  function buildHref(nextPage: number) {
    const qs = new URLSearchParams();
    qs.set("page", String(nextPage));
    if (q) qs.set("q", q);
    return `/users?${qs}`;
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Users</h1>
      <form className="mt-4 flex flex-wrap gap-2" action="/users" method="get">
        <input type="hidden" name="page" value="1" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Subscriber ID, phone, email…"
          className="min-w-[240px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Search
        </button>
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
                  <th className="px-3 py-2 font-semibold">Subscriber</th>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Phone</th>
                  <th className="px-3 py-2 font-semibold">Email</th>
                  <th className="px-3 py-2 font-semibold">Plan</th>
                  <th className="px-3 py-2 font-semibold">Free min</th>
                  <th className="px-3 py-2 font-semibold" />
                </tr>
              </thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-3 py-2 font-mono text-xs">{u.id}</td>
                    <td className="px-3 py-2 font-mono">{u.subscriberId}</td>
                    <td className="px-3 py-2">{u.name}</td>
                    <td className="px-3 py-2">{u.phone ?? "—"}</td>
                    <td className="px-3 py-2">{u.email ?? "—"}</td>
                    <td className="px-3 py-2">{u.currentPlanId ?? "—"}</td>
                    <td className="px-3 py-2">{u.freeMinutes}</td>
                    <td className="px-3 py-2">
                      <Link href={`/users/${u.id}`} className="text-blue-600 hover:underline dark:text-blue-400">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta ? <ListPagination page={meta.page} totalPages={meta.totalPages} buildHref={buildHref} /> : null}
          {meta ? (
            <p className="mt-2 text-xs text-zinc-500">
              {meta.total} user{meta.total === 1 ? "" : "s"}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export default function UsersListPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <UsersListInner />
    </Suspense>
  );
}
