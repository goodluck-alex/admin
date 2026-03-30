"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { adminGetJson, adminPostJson, type AdminListMeta } from "@/lib/api";
import { ListPagination } from "@/components/ListPagination";
import { ListEmpty } from "@/components/ListEmpty";

type RoomRow = {
  id: string;
  name: string;
  status: string;
  privacy: string;
  createdAt: string;
  endedAt: string | null;
  participantCount: number;
  host: { id: number; subscriberId: number; name: string; phone: string | null; email: string | null };
};

function VoiceRoomsInner() {
  const sp = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<RoomRow[]>([]);
  const [meta, setMeta] = useState<AdminListMeta | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyRoom, setBusyRoom] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("limit", "20");
    return adminGetJson<{ data: RoomRow[] } & AdminListMeta>(`/voice-rooms?${qs}`)
      .then((res) => {
        setData(res.data);
        setMeta({ page: res.page, limit: res.limit, total: res.total, totalPages: res.totalPages });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [page, reloadKey]);

  useEffect(() => {
    void load();
  }, [load]);

  function buildHref(nextPage: number) {
    return `/voice-rooms?page=${nextPage}`;
  }

  async function onEnd(roomId: string) {
    if (!window.confirm("End this voice room now? (audited)")) return;
    setBusyRoom(roomId);
    try {
      await adminPostJson(`/voice-rooms/${encodeURIComponent(roomId)}/end`, {});
      setReloadKey((k) => k + 1);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusyRoom(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Voice rooms</h1>
      <p className="mt-1 text-sm text-zinc-500">End room forces status to ended (ops override).</p>
      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-4 text-zinc-500">Loading…</p> : null}
      {!loading && !error && data.length === 0 ? <ListEmpty message="No voice rooms on this page." /> : null}
      {!loading && !error && data.length > 0 ? (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
                <tr>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Host</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Privacy</th>
                  <th className="px-3 py-2 font-semibold">Participants</th>
                  <th className="px-3 py-2 font-semibold">Created</th>
                  <th className="px-3 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="max-w-[140px] truncate px-3 py-2 font-medium">{r.name}</td>
                    <td className="px-3 py-2">
                      {r.host.name}{" "}
                      <span className="text-zinc-500">(sub {r.host.subscriberId})</span>
                    </td>
                    <td className="px-3 py-2">{r.status}</td>
                    <td className="px-3 py-2">{r.privacy}</td>
                    <td className="px-3 py-2">{r.participantCount}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-zinc-600">{r.createdAt.slice(0, 19)}</td>
                    <td className="px-3 py-2">
                      {r.status === "active" ? (
                        <button
                          type="button"
                          disabled={busyRoom === r.id}
                          onClick={() => void onEnd(r.id)}
                          className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {busyRoom === r.id ? "…" : "End"}
                        </button>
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

export default function VoiceRoomsPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
      <VoiceRoomsInner />
    </Suspense>
  );
}
