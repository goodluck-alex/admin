"use client";

import { useCallback, useEffect, useState } from "react";
import { adminGetJson, adminPatchJson, adminPostJson } from "@/lib/api";
import { AdminAuditPanel } from "@/components/AdminAuditPanel";
import { useAdminSession } from "@/components/AdminSession";

type PlanRow = {
  id: string;
  name: string;
  price: number;
  durationDays: number | null;
  unlimitedCalls: boolean;
  dailyFreeMinutes: number | null;
  active: boolean;
};

export default function PlansPage() {
  const { canManageCatalog } = useAdminSession();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<PlanRow[]>([]);
  const [auditKey, setAuditKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [cId, setCId] = useState("");
  const [cName, setCName] = useState("");
  const [cPrice, setCPrice] = useState("0");
  const [cDays, setCDays] = useState("");
  const [cUnlimited, setCUnlimited] = useState(false);
  const [cDaily, setCDaily] = useState("0");
  const [cActive, setCActive] = useState(true);
  const [createMsg, setCreateMsg] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    return adminGetJson<{ data: PlanRow[] }>("/plans")
      .then((res) => setRows(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateMsg("");
    if (!window.confirm("Create this plan?")) return;
    try {
      await adminPostJson("/plans", {
        id: cId.trim(),
        name: cName.trim(),
        price: parseFloat(cPrice),
        durationDays: cDays.trim() === "" ? null : parseInt(cDays, 10),
        unlimitedCalls: cUnlimited,
        dailyFreeMinutes: parseInt(cDaily, 10) || 0,
        active: cActive,
      });
      setCId("");
      setCName("");
      setCPrice("0");
      setCDays("");
      setCUnlimited(false);
      setCDaily("0");
      setCActive(true);
      setAuditKey((k) => k + 1);
      await load();
      setCreateMsg("Created.");
    } catch (err) {
      setCreateMsg(err instanceof Error ? err.message : "Failed");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Plans</h1>
      <p className="mt-1 text-sm text-zinc-500">Catalog including inactive. Create/edit requires superadmin; changes are audited.</p>

      {!canManageCatalog ? (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
          You have read-only access to plans. Ask a superadmin to change catalog entries.
        </p>
      ) : null}

      {canManageCatalog ? (
      <section className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Create plan</h2>
        <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={onCreate}>
          <label className="text-xs">
            <span className="text-zinc-500">id</span>
            <input
              value={cId}
              onChange={(e) => setCId(e.target.value)}
              className="mt-1 block w-28 rounded border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
              placeholder="weekly"
            />
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">name</span>
            <input
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              className="mt-1 block w-40 rounded border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">price</span>
            <input
              type="number"
              step="any"
              value={cPrice}
              onChange={(e) => setCPrice(e.target.value)}
              className="mt-1 block w-24 rounded border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">days</span>
            <input
              value={cDays}
              onChange={(e) => setCDays(e.target.value)}
              placeholder="empty = none"
              className="mt-1 block w-20 rounded border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="flex items-center gap-1 text-xs">
            <input type="checkbox" checked={cUnlimited} onChange={(e) => setCUnlimited(e.target.checked)} />
            Unlimited calls
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">daily free min</span>
            <input
              value={cDaily}
              onChange={(e) => setCDaily(e.target.value)}
              className="mt-1 block w-16 rounded border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="flex items-center gap-1 text-xs">
            <input type="checkbox" checked={cActive} onChange={(e) => setCActive(e.target.checked)} />
            Active
          </label>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Create
          </button>
        </form>
        {createMsg ? <p className="mt-2 text-sm text-zinc-600">{createMsg}</p> : null}
      </section>
      ) : null}

      {error ? <p className="mt-4 text-red-600">{error}</p> : null}
      {loading ? <p className="mt-4 text-zinc-500">Loading…</p> : null}

      {!loading ? (
        <div className="mt-4 space-y-4">
          {rows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-600 dark:bg-zinc-900/40 dark:text-zinc-400">
              No plans in catalog.
            </p>
          ) : (
            rows.map((p) => (
              <PlanEditRow
                key={p.id}
                plan={p}
                readOnly={!canManageCatalog}
                expanded={editingId === p.id}
                onToggle={() => setEditingId(editingId === p.id ? null : p.id)}
                onSaved={async () => {
                  setAuditKey((k) => k + 1);
                  await load();
                  setEditingId(null);
                }}
              />
            ))
          )}
        </div>
      ) : null}

      <AdminAuditPanel key={auditKey} entity="plan" title="Recent plan catalog changes" />
    </div>
  );
}

function PlanEditRow({
  plan,
  readOnly,
  expanded,
  onToggle,
  onSaved,
}: {
  plan: PlanRow;
  readOnly?: boolean;
  expanded: boolean;
  onToggle: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(plan.name);
  const [price, setPrice] = useState(String(plan.price));
  const [days, setDays] = useState(plan.durationDays == null ? "" : String(plan.durationDays));
  const [unlimited, setUnlimited] = useState(plan.unlimitedCalls);
  const [daily, setDaily] = useState(String(plan.dailyFreeMinutes ?? 0));
  const [active, setActive] = useState(plan.active);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(plan.name);
    setPrice(String(plan.price));
    setDays(plan.durationDays == null ? "" : String(plan.durationDays));
    setUnlimited(plan.unlimitedCalls);
    setDaily(String(plan.dailyFreeMinutes ?? 0));
    setActive(plan.active);
  }, [plan]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!window.confirm(`Update plan "${plan.id}"?`)) return;
    setMsg("");
    setBusy(true);
    try {
      await adminPatchJson(`/plans/${plan.id}`, {
        name: name.trim(),
        price: parseFloat(price),
        durationDays: days.trim() === "" ? null : parseInt(days, 10),
        unlimitedCalls: unlimited,
        dailyFreeMinutes: parseInt(daily, 10) || 0,
        active,
      });
      setMsg("Saved.");
      await onSaved();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="font-mono text-sm font-semibold">{plan.id}</div>
        {readOnly ? null : (
          <button
            type="button"
            onClick={onToggle}
            className="text-sm text-blue-600 hover:underline dark:text-blue-400"
          >
            {expanded ? "Close" : "Edit"}
          </button>
        )}
      </div>
      {!expanded ? (
        <div className="border-t border-zinc-100 px-3 py-2 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          {plan.name} · ${plan.price} · active: {plan.active ? "yes" : "no"}
        </div>
      ) : (
        <form className="space-y-2 border-t border-zinc-100 p-3 dark:border-zinc-800" onSubmit={onSave}>
          <div className="flex flex-wrap gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
            <input
              type="number"
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-24 rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
            <input
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="days"
              className="w-20 rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} />
              Unlimited
            </label>
            <input
              value={daily}
              onChange={(e) => setDaily(e.target.value)}
              className="w-16 rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Active
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          {msg ? <span className="ml-2 text-sm text-zinc-600">{msg}</span> : null}
        </form>
      )}
    </div>
  );
}
