"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminGetJson, adminPatchJson } from "@/lib/api";
import { AdminAuditPanel } from "@/components/AdminAuditPanel";

type PaymentDetailPayload = {
  payment: Record<string, unknown>;
  user: { id: number; subscriberId: number; name: string; email: string | null; phone: string | null } | null;
  plan: { id: string; name: string; price: number } | null;
};

const NEXT_STATUS: Record<string, string[]> = {
  created: ["pending", "failed", "cancelled", "expired"],
  pending: ["succeeded", "failed", "cancelled", "expired"],
};

export default function PaymentDetailPage() {
  const params = useParams();
  const id = String(params.id || "");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState<PaymentDetailPayload | null>(null);
  const [auditKey, setAuditKey] = useState(0);
  const [nextStatus, setNextStatus] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [statusBusy, setStatusBusy] = useState(false);

  const load = useCallback(() => {
    if (!id) return Promise.resolve();
    setLoading(true);
    setError("");
    return adminGetJson<{ data: PaymentDetailPayload }>(`/payments/${id}`)
      .then((res) => setPayload(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const status = String(payload?.payment?.status ?? "");
  const options = NEXT_STATUS[status] || [];

  useEffect(() => {
    const opts = NEXT_STATUS[status] || [];
    setNextStatus((prev) => (opts.includes(prev) ? prev : opts[0] || ""));
  }, [status]);

  async function applyStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !nextStatus) return;
    if (!window.confirm(`Set payment status to "${nextStatus}"? Allowed transitions only; action is audited.`)) return;
    setStatusMsg("");
    setStatusBusy(true);
    try {
      await adminPatchJson(`/payments/${id}`, { status: nextStatus });
      setStatusMsg("Updated.");
      setAuditKey((k) => k + 1);
      await load();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setStatusBusy(false);
    }
  }

  if (loading) return <p className="text-zinc-500">Loading…</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!payload) return null;

  const { payment, user, plan } = payload;
  const payId = String(payment.id ?? payment.paymentId ?? id);

  return (
    <div>
      <Link href="/payments" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
        ← All payments
      </Link>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Payment</h1>
      <p className="font-mono text-xs text-zinc-500 break-all">{payId}</p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Status: <strong>{status}</strong> · Use the Trace tab for timeline / dead-letter.
      </p>

      {user ? (
        <p className="mt-4 text-sm">
          User:{" "}
          <Link href={`/users/${user.id}`} className="text-blue-600 hover:underline dark:text-blue-400">
            {user.name} (#{user.id}, sub {user.subscriberId})
          </Link>
        </p>
      ) : null}
      {plan ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Plan: {plan.name} ({plan.id}) — {plan.price}
        </p>
      ) : null}

      {options.length > 0 ? (
        <section className="mt-6 max-w-md rounded-xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Ops: change status</h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Only policy-allowed targets (same rules as automated flows). Terminal states cannot be changed here.
          </p>
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={applyStatus}>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
            >
              {options.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={statusBusy}
              className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {statusBusy ? "Applying…" : "Apply"}
            </button>
          </form>
          {statusMsg ? <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{statusMsg}</p> : null}
        </section>
      ) : null}

      <pre className="mt-6 max-h-[50vh] overflow-auto rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900">
        {JSON.stringify(payment, null, 2)}
      </pre>

      <AdminAuditPanel key={auditKey} entity="payment" entityId={payId} />
    </div>
  );
}
