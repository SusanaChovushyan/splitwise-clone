import { useCallback, useEffect, useState } from "react";
import { notificationsApi } from "../../services/api";

const TYPE_LABEL = {
  NEW_EXPENSE: "Expense",
  DEBT_UPDATE: "Balances",
  SETTLEMENT: "Settlement",
};

function formatTs(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function NotificationsList({ userId, pollMs = 60000 }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [marking, setMarking] = useState(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError("");
    try {
      const data = await notificationsApi.list(userId, { page: 1, limit: 40 });
      setItems(data.items || []);
    } catch (e) {
      setError(e.message || "Failed to load");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!pollMs || !userId) return undefined;
    const t = setInterval(load, pollMs);
    return () => clearInterval(t);
  }, [load, pollMs, userId]);

  const unread = items.filter((n) => !n.read).length;

  const markRead = async (id) => {
    setMarking(id);
    try {
      await notificationsApi.markRead(id);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      /* ignore */
    } finally {
      setMarking(null);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Notifications
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#1CC29F] px-1 text-[10px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close"
            className="fixed inset-0 z-40 cursor-default bg-transparent"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-2 w-[min(100vw-2rem,22rem)] max-h-[min(70vh,24rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-3 py-2">
              <span className="text-sm font-semibold text-slate-900">
                Notifications
              </span>
              <button
                type="button"
                onClick={() => load()}
                className="text-xs font-medium text-[#1CC29F] hover:underline"
              >
                Refresh
              </button>
            </div>
            {loading && items.length === 0 && (
              <p className="px-3 py-4 text-sm text-slate-500">Loading…</p>
            )}
            {error && (
              <p className="px-3 py-2 text-sm text-red-600">{error}</p>
            )}
            {!loading && !error && items.length === 0 && (
              <p className="px-3 py-4 text-sm text-slate-500">No notifications.</p>
            )}
            <ul className="divide-y divide-slate-100">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={`px-3 py-2.5 text-sm ${
                    n.read ? "bg-white" : "bg-emerald-50/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {TYPE_LABEL[n.type] || n.type}
                      </div>
                      <p className="mt-0.5 text-slate-800">{n.message}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatTs(n.timestamp)}
                      </p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        disabled={marking === n.id}
                        onClick={() => markRead(n.id)}
                        className="shrink-0 rounded border border-slate-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {marking === n.id ? "…" : "Read"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
