"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { adminGetJson, type AdminListMeta } from "@/lib/api";
import { ListPagination } from "@/components/ListPagination";
import { ListEmpty } from "@/components/ListEmpty";

type AuditRow = {
  id: string;
  action: string;
  entity: string | null;
  entityId: string | null;
  createdAt: string;
  admin: { email: string; name: string | null; role: string };
  payload: unknown;
  ip: string | null;
};

function AuditLogsInner() {
  const sp = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const entity = sp.get("entity") || "";
  const entityId = sp.get("entityId") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [meta, setMeta] = useState<AdminListMeta | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("limit", "20");
    if (entity.trim()) qs.set("entity", entity.trim());
    if (entityId.trim()) qs.set("entityId", entityId.trim());
    return adminGetJson<{ data: AuditRow[] } & AdminListMeta>(`/audit-logs?${qs}`)
      .then((res) => {
        setRows(res.data);
        setMeta({ page: res.page, limit: res.limit, total: res.total, totalPages: res.totalPages });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [page, entity, entityId]);

  useEffect(() => {
    void load();
  }, [load]);

  function buildHref(nextPage: number) {
    const qs = new URLSearchParams();
    qs.set("page", String(nextPage));
    if (entity.trim()) qs.set("entity", entity.trim());
    if (entityId.trim()) qs.set("entityId", entityId.trim());
    return `/audit-logs?${qs}`;
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Audit log</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Immutable history of admin writes (user, plan, payment, referral, voice room, etc.).
      </p>

      <form className="mt-4 flex flex-wrap gap-2" action="/audit-logs" method="get">
        <input type="hidden" name="page" value="1" />
        <input
          name="entity"
          defaultValue={entity}
          placeholder="entity e.g. user, plan, payment"
          className="min-w-[200px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
        />
        <input
          name="entityId"
          defaultValue={entityId}
          placeholder="entity id"
          className="min-w-[160px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
        />
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Filter
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-4 text-zinc-500">Loading…</p> : null}

      {!loading && !error && rows.length === 0 ? (
        <ListEmpty message="No audit entries for this filter (or none yet)." />
      ) : null}

      {!loading && !error && rows.length > 0 ? (
        <>
          <div className="mt-4 space-y-3">
            {rows.map((r) => (
              <article
                key={r.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{r.action}</span>
                  <time className="text-xs text-zinc-500">{r.createdAt.replace("T", " ").slice(0, 19)} UTC</time>
                </div>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  {r.admin?.email}
                  {r.entity ? (
                    <>
                      {" "}
                      ·{" "}
                      <span className="font-mono">{r.entity}</span>
                      {r.entityId ? (
                        <>
                          {" "}
                          <Link
                            href={entityLink(r.entity, r.entityId)}
                            className="text-blue-600 hover:underline dark:text-blue-400"
                          >
                            {r.entityId}
                          </Link>
                        </>
                      ) : null}
                    </>
                  ) : null}
                  {r.ip ? <span className="text-zinc-500"> · {r.ip}</span> : null}
                </p>
                <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-zinc-50 p-2 text-[11px] dark:bg-zinc-950">
                  {JSON.stringify(r.payload, null, 2)}
                </pre>
              </article>
            ))}
          </div>
          {meta ? <ListPagination page={meta.page} totalPages={meta.totalPages} buildHref={buildHref} /> : null}
          {meta ? (
            <p className="mt-2 text-xs text-zinc-500">
              {meta.total} entr{meta.total === 1 ? "y" : "ies"}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function entityLink(entity: string | null, entityId: string): string {
  const e = String(entity || "").toLowerCase();
  if (e === "user") return `/users/${entityId}`;
  if (e === "payment") return `/payments/${entityId}`;
  if (e === "plan") return `/plans`;
  if (e === "referral") return `/referrals`;
  if (e === "voice_room") return `/voice-rooms`;
  return `/audit-logs?entity=${encodeURIComponent(entity || "")}&entityId=${encodeURIComponent(entityId)}`;
}

export default function AuditLogsPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <AuditLogsInner />
    </Suspense>
  );
}
