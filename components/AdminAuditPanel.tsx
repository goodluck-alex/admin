"use client";

import { useEffect, useState } from "react";
import { adminGetJson } from "@/lib/api";

type AuditRow = {
  id: string;
  action: string;
  entity: string | null;
  entityId: string | null;
  createdAt: string;
  admin: { email: string; name: string | null };
  payload: unknown;
};

export function AdminAuditPanel({
  entity,
  entityId,
  title = "Recent audit log",
}: {
  entity: string;
  entityId?: string;
  title?: string;
}) {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!entity) return;
    let cancelled = false;
    setLoading(true);
    const qs = new URLSearchParams();
    qs.set("entity", entity);
    if (entityId != null && String(entityId).trim() !== "") {
      qs.set("entityId", String(entityId).trim());
    }
    qs.set("limit", "20");
    adminGetJson<{ data: AuditRow[] }>(`/audit-logs?${qs}`)
      .then((r) => {
        if (!cancelled) setRows(r.data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load audit");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entity, entityId]);

  return (
    <section className="mt-10 border-t border-zinc-200 pt-8 dark:border-zinc-800">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-2 text-sm text-zinc-500">Loading audit…</p> : null}
      {!loading && !error && rows.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">No audit entries yet.</p>
      ) : null}
      <ul className="mt-3 space-y-3">
        {rows.map((r) => (
          <li
            key={r.id}
            className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50"
          >
            <div className="flex flex-wrap justify-between gap-2 text-zinc-600 dark:text-zinc-400">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">{r.action}</span>
              <span>{r.createdAt.slice(0, 19).replace("T", " ")}</span>
            </div>
            <div className="mt-1 text-zinc-500">
              {r.admin?.email}
              {r.admin?.name ? ` (${r.admin.name})` : ""}
            </div>
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all text-[11px] text-zinc-700 dark:text-zinc-300">
              {JSON.stringify(r.payload, null, 2)}
            </pre>
          </li>
        ))}
      </ul>
    </section>
  );
}
