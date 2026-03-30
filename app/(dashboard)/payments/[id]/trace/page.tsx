"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { adminGetJson } from "@/lib/api";

type TracePayload = {
  ok: boolean;
  payment: Record<string, unknown>;
  trace: { timeline: unknown[]; deadLetter: unknown[] };
};

export default function PaymentTracePage() {
  const params = useParams();
  const id = String(params.id || "");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState<TracePayload | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    adminGetJson<{ data: TracePayload }>(`/payments/${id}/trace`)
      .then((res) => {
        if (!cancelled) setPayload(res.data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load trace");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <p className="text-zinc-500">Loading trace…</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!payload) return null;

  const { payment, trace } = payload;

  return (
    <div>
      <Link href="/payments" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
        ← All payments
      </Link>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Payment trace</h1>
      <p className="font-mono text-xs text-zinc-500 break-all">{String(payment.paymentId ?? payment.id)}</p>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Status: {String(payment.status)}</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Timeline</h2>
        <p className="text-xs text-zinc-500">{trace.timeline.length} event(s)</p>
        <ul className="mt-3 space-y-2">
          {trace.timeline.length === 0 ? (
            <li className="text-sm text-zinc-500">No timeline entries.</li>
          ) : (
            trace.timeline.map((ev, i) => (
              <li
                key={i}
                className="rounded-lg border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <pre className="overflow-x-auto whitespace-pre-wrap break-all">{JSON.stringify(ev, null, 2)}</pre>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Dead letter</h2>
        <p className="text-xs text-zinc-500">{trace.deadLetter.length} entr(y/ies)</p>
        <ul className="mt-3 space-y-2">
          {trace.deadLetter.length === 0 ? (
            <li className="text-sm text-zinc-500">No dead-letter events.</li>
          ) : (
            trace.deadLetter.map((ev, i) => (
              <li
                key={i}
                className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/40"
              >
                <pre className="overflow-x-auto whitespace-pre-wrap break-all">{JSON.stringify(ev, null, 2)}</pre>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
