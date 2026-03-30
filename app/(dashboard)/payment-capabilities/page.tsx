"use client";

import { useCallback, useEffect, useState } from "react";
import { adminGetJson, adminPatchJson, adminPostJson } from "@/lib/api";
import { useAdminSession } from "@/components/AdminSession";
import { ListEmpty } from "@/components/ListEmpty";

type CapRow = {
  id: string;
  paymentMethod: string;
  provider: string;
  country: string;
  currency: string;
  active: boolean;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
};

export default function PaymentCapabilitiesPage() {
  const { canManageCatalog } = useAdminSession();
  const [rows, setRows] = useState<CapRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [formBusy, setFormBusy] = useState(false);

  const [fMethod, setFMethod] = useState("mobile_money");
  const [fProvider, setFProvider] = useState("");
  const [fCountry, setFCountry] = useState("UG");
  const [fCurrency, setFCurrency] = useState("UGX");
  const [fActive, setFActive] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    adminGetJson<{ data: CapRow[] }>("/payment-capabilities")
      .then((r) => setRows(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(row: CapRow) {
    setBusyId(row.id);
    try {
      await adminPatchJson<{ data: CapRow }>(`/payment-capabilities/${row.id}`, { active: !row.active });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setFormBusy(true);
    try {
      await adminPostJson("/payment-capabilities", {
        paymentMethod: fMethod,
        provider: fProvider,
        country: fCountry,
        currency: fCurrency,
        active: fActive,
      });
      setFProvider("");
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setFormBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Payment capabilities</h1>
      <p className="mt-2 max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
        Rows here control which <strong>method / provider / country / currency</strong> combinations are eligible in the
        app. The API also applies <strong>environment overrides</strong>: crypto can appear when{" "}
        <code className="rounded bg-zinc-200 px-1 dark:bg-zinc-800">USDT_WALLET</code> (or{" "}
        <code className="rounded bg-zinc-200 px-1 dark:bg-zinc-800">USDT_TRC20_MASTER_ADDRESS</code>) is set; card when{" "}
        <code className="rounded bg-zinc-200 px-1 dark:bg-zinc-800">CARD_GATEWAY_ENABLED=true</code>. Those can expose
        methods even if a DB row is inactive — tune both DB and env for production.
      </p>

      {!canManageCatalog ? (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
          Read-only: toggling and creating rows requires a superadmin.
        </p>
      ) : null}

      {canManageCatalog ? (
      <section className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Add row</h2>
        <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={onCreate}>
          <label className="text-xs">
            <span className="text-zinc-500">Method</span>
            <select
              value={fMethod}
              onChange={(e) => setFMethod(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            >
              <option value="mobile_money">mobile_money</option>
              <option value="crypto">crypto</option>
              <option value="card">card</option>
            </select>
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">Provider</span>
            <input
              value={fProvider}
              onChange={(e) => setFProvider(e.target.value)}
              placeholder="e.g. MTN"
              className="mt-1 block w-36 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">Country</span>
            <input
              value={fCountry}
              onChange={(e) => setFCountry(e.target.value.toUpperCase())}
              placeholder="UG"
              className="mt-1 block w-20 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="text-xs">
            <span className="text-zinc-500">Currency</span>
            <input
              value={fCurrency}
              onChange={(e) => setFCurrency(e.target.value.toUpperCase())}
              placeholder="UGX"
              className="mt-1 block w-24 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={fActive} onChange={(e) => setFActive(e.target.checked)} />
            Active
          </label>
          <button
            type="submit"
            disabled={formBusy}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {formBusy ? "Creating…" : "Create"}
          </button>
        </form>
        {formError ? <p className="mt-2 text-sm text-red-600">{formError}</p> : null}
      </section>
      ) : null}

      {error ? <p className="mt-6 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-6 text-zinc-500">Loading…</p> : null}

      {!loading && rows.length === 0 ? <ListEmpty message="No capability rows yet." /> : null}

      {!loading && rows.length > 0 ? (
        <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
              <tr>
                <th className="px-3 py-2 font-semibold">Method</th>
                <th className="px-3 py-2 font-semibold">Provider</th>
                <th className="px-3 py-2 font-semibold">Country</th>
                <th className="px-3 py-2 font-semibold">Currency</th>
                <th className="px-3 py-2 font-semibold">Active</th>
                <th className="px-3 py-2 font-semibold">Metadata</th>
                <th className="px-3 py-2 font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800">
                  <td className="px-3 py-2">{r.paymentMethod}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.provider}</td>
                  <td className="px-3 py-2">{r.country}</td>
                  <td className="px-3 py-2">{r.currency}</td>
                  <td className="px-3 py-2">
                    {canManageCatalog ? (
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void toggleActive(r)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          r.active
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                            : "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200"
                        }`}
                      >
                        {busyId === r.id ? "…" : r.active ? "On" : "Off"}
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-500">{r.active ? "On" : "Off"}</span>
                    )}
                  </td>
                  <td className="max-w-[200px] truncate px-3 py-2 font-mono text-xs text-zinc-500">
                    {r.metadata == null ? "—" : JSON.stringify(r.metadata)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-500">{r.updatedAt.slice(0, 19)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
