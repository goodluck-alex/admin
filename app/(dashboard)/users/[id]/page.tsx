"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { adminGetJson, adminPatchJson } from "@/lib/api";
import { AdminAuditPanel } from "@/components/AdminAuditPanel";

type UserDetail = {
  id: number;
  subscriberId: number;
  name: string;
  email: string | null;
  phone: string | null;
  freeMinutes: number;
  currentPlanId: string | null;
  planExpiry: string | null;
  createdAt: string;
  lastDailyMinutesAt: string | null;
  tokenVersion: number;
  signupDeviceKey: string | null;
  signupIpHash: string | null;
};

export default function UserDetailPage() {
  const params = useParams();
  const id = String(params.id || "");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<UserDetail | null>(null);
  const [counts, setCounts] = useState<{ payments: number; referralsMade: number; subscriptions: number } | null>(
    null
  );
  const [auditKey, setAuditKey] = useState(0);

  const [freeMinutes, setFreeMinutes] = useState("");
  const [currentPlanId, setCurrentPlanId] = useState("");
  const [planExpiry, setPlanExpiry] = useState("");
  const [bumpTv, setBumpTv] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);

  const load = useCallback(() => {
    if (!id) return Promise.resolve();
    setLoading(true);
    setError("");
    return adminGetJson<{
      data: { user: UserDetail; counts: { payments: number; referralsMade: number; subscriptions: number } };
    }>(`/users/${id}`)
      .then((res) => {
        setUser(res.data.user);
        setCounts(res.data.counts);
        const u = res.data.user;
        setFreeMinutes(String(u.freeMinutes));
        setCurrentPlanId(u.currentPlanId ?? "");
        if (u.planExpiry) {
          const d = new Date(u.planExpiry);
          const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
          setPlanExpiry(local.toISOString().slice(0, 16));
        } else {
          setPlanExpiry("");
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !user) return;
    if (!window.confirm("Apply these changes to the user? This is logged in the audit trail.")) return;
    setSaveMsg("");
    setSaveBusy(true);
    try {
      const fm = parseFloat(freeMinutes);
      if (!Number.isFinite(fm) || fm < 0) {
        setSaveMsg("Free minutes must be a valid non-negative number.");
        setSaveBusy(false);
        return;
      }
      const body: Record<string, unknown> = {
        freeMinutes: fm,
        currentPlanId: currentPlanId.trim() || null,
      };
      if (planExpiry.trim()) {
        body.planExpiry = new Date(planExpiry).toISOString();
      } else {
        body.planExpiry = null;
      }
      if (bumpTv) body.bumpTokenVersion = true;

      await adminPatchJson(`/users/${id}`, body);
      setBumpTv(false);
      setSaveMsg("Saved.");
      setAuditKey((k) => k + 1);
      await load();
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaveBusy(false);
    }
  }

  if (loading) return <p className="text-zinc-500">Loading…</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!user) return null;

  return (
    <div>
      <Link href="/users" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
        ← Users
      </Link>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{user.name}</h1>
      <p className="text-sm text-zinc-500">
        User #{user.id} · Subscriber {user.subscriberId}
      </p>

      <dl className="mt-6 grid max-w-xl gap-3 text-sm">
        <div className="flex justify-between gap-4 border-b border-zinc-200 py-2 dark:border-zinc-800">
          <dt className="text-zinc-500">Phone</dt>
          <dd className="text-right font-medium text-zinc-900 dark:text-zinc-100">{user.phone ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-zinc-200 py-2 dark:border-zinc-800">
          <dt className="text-zinc-500">Email</dt>
          <dd className="text-right font-medium text-zinc-900 dark:text-zinc-100">{user.email ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-zinc-200 py-2 dark:border-zinc-800">
          <dt className="text-zinc-500">Token version</dt>
          <dd className="text-right font-mono text-zinc-900 dark:text-zinc-100">{user.tokenVersion}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-zinc-200 py-2 dark:border-zinc-800">
          <dt className="text-zinc-500">Created</dt>
          <dd className="text-right text-zinc-900 dark:text-zinc-100">{user.createdAt}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-zinc-200 py-2 dark:border-zinc-800">
          <dt className="text-zinc-500">Signup device key</dt>
          <dd className="max-w-xs truncate text-right font-mono text-xs text-zinc-700 dark:text-zinc-300">
            {user.signupDeviceKey ?? "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-zinc-500">Signup IP hash</dt>
          <dd className="max-w-xs truncate text-right font-mono text-xs text-zinc-700 dark:text-zinc-300">
            {user.signupIpHash ?? "—"}
          </dd>
        </div>
      </dl>

      {counts ? (
        <div className="mt-8 flex flex-wrap gap-4 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Payments: {counts.payments}</span>
          <span className="text-zinc-600 dark:text-zinc-400">Referrals made: {counts.referralsMade}</span>
          <Link
            href={`/subscriptions?userId=${user.id}`}
            className="text-blue-600 hover:underline dark:text-blue-400"
          >
            Subscriptions: {counts.subscriptions} →
          </Link>
        </div>
      ) : null}

      <section className="mt-10 max-w-xl rounded-xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900 dark:bg-amber-950/30">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Support actions</h2>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
          Changes are audited. Bumping token version signs the user out everywhere.
        </p>
        <form className="mt-4 space-y-3" onSubmit={onSave}>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Free minutes</span>
            <input
              type="number"
              step="any"
              min={0}
              value={freeMinutes}
              onChange={(e) => setFreeMinutes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Current plan id</span>
            <input
              value={currentPlanId}
              onChange={(e) => setCurrentPlanId(e.target.value)}
              placeholder="free, daily, weekly, monthly…"
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Plan expiry (local)</span>
            <input
              type="datetime-local"
              value={planExpiry}
              onChange={(e) => setPlanExpiry(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950"
            />
            <span className="mt-1 block text-xs text-zinc-500">Clear the field and save to remove expiry.</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={bumpTv} onChange={(e) => setBumpTv(e.target.checked)} />
            Bump token version (logout all sessions)
          </label>
          <button
            type="submit"
            disabled={saveBusy}
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            {saveBusy ? "Saving…" : "Save changes"}
          </button>
          {saveMsg ? <p className="text-sm text-zinc-700 dark:text-zinc-300">{saveMsg}</p> : null}
        </form>
      </section>

      <AdminAuditPanel key={auditKey} entity="user" entityId={id} />
    </div>
  );
}
