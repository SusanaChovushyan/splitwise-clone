import { useCallback, useEffect, useState } from "react";
import { groupFinanceApi } from "../../services/api";

const ACTION_LABEL = {
  ADD_EXPENSE: "added an expense",
  EDIT_EXPENSE: "edited an expense",
  DELETE_EXPENSE: "deleted an expense",
  SETTLEMENT: "recorded a settlement",
};

function formatTs(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function actionLabel(row) {
  const t = row.actionType || row.action;
  if (t === "SETTLEMENT" && row.fromName && row.toName) {
    return `${row.fromName} → ${row.toName}`;
  }
  return ACTION_LABEL[t] || t;
}

export default function ActivityLogList({ groupId, refreshKey = 0 }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadPage = useCallback(
    async (nextPage, append) => {
      if (!groupId) return;
      const isFirst = nextPage === 1;
      if (isFirst) setLoading(true);
      else setLoadingMore(true);
      setError("");
      try {
        const data = await groupFinanceApi.activity(groupId, {
          page: nextPage,
          limit: 15,
        });
        const chunk = data.items || [];
        setItems((prev) => (append ? [...prev, ...chunk] : chunk));
        setHasMore(Boolean(data.hasMore));
        setTotal(data.total ?? 0);
        setPage(nextPage);
      } catch (e) {
        setError(e.message || "Failed to load activity");
        if (!append) setItems([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [groupId]
  );

  useEffect(() => {
    setPage(1);
    loadPage(1, false);
  }, [groupId, refreshKey, loadPage]);

  const loadMore = () => {
    if (!hasMore || loadingMore) return;
    loadPage(page + 1, true);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">Activity</h3>
        {total > 0 && (
          <span className="text-xs text-slate-500">{total} events</span>
        )}
      </div>

      {loading && <p className="mt-4 text-sm text-slate-500">Loading…</p>}
      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">No activity yet.</p>
      )}

      <ul className="mt-4 space-y-3">
        {items.map((row) => {
          const who =
            (row.userName && row.userName.trim()) ||
            row.userEmail ||
            "Someone";
          const label = actionLabel(row);
          const amt =
            row.amount != null ? `$${Number(row.amount).toFixed(2)}` : "—";
          const detail =
            row.description ||
            row.summary ||
            (row.targetMissing ? "(removed)" : "");
          return (
            <li
              key={row.id}
              className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-sm"
            >
              <div className="font-medium text-slate-900">{who}</div>
              <div className="text-slate-600">
                {label}
                {detail ? ` · ${detail}` : ""}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                <span>{amt}</span>
                <span>{formatTs(row.timestamp)}</span>
              </div>
            </li>
          );
        })}
      </ul>

      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loadingMore ? "Loading…" : "Load more"}
        </button>
      )}
    </section>
  );
}
