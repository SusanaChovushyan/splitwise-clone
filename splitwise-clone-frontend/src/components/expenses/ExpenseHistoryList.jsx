import { useCallback, useEffect, useState } from "react";
import { expensesApi } from "../../services/api";
import ExpenseItem from "./ExpenseItem";
import EditExpenseForm from "./EditExpenseForm";

export default function ExpenseHistoryList({
  groupId,
  members,
  currentUserId,
  onFinancesChanged,
  refreshKey = 0,
  canEdit = true,
}) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadPage = useCallback(
    async (nextPage, append) => {
      if (!groupId) return;
      if (nextPage === 1) setLoading(true);
      else setLoadingMore(true);
      setError("");
      try {
        const data = await expensesApi.listByGroup(groupId, {
          page: nextPage,
          limit: 20,
          sort: "date",
          order: "desc",
        });
        const chunk = data.expenses || [];
        setExpenses((prev) => (append ? [...prev, ...chunk] : chunk));
        setHasMore(Boolean(data.hasMore));
        setPage(nextPage);
      } catch (e) {
        setError(e.message || "Could not load expenses");
        if (!append) setExpenses([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [groupId]
  );

  useEffect(() => {
    loadPage(1, false);
  }, [groupId, refreshKey, loadPage]);

  const bump = () => {
    loadPage(1, false);
    onFinancesChanged?.();
  };

  const loadMore = () => {
    if (!hasMore || loadingMore) return;
    loadPage(page + 1, true);
  };

  return (
    <>
      {loading && (
        <p className="text-sm text-slate-500">Loading expenses…</p>
      )}
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && expenses.length === 0 && (
        <p className="text-sm text-slate-500">No expenses yet.</p>
      )}
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {expenses.map((ex) => (
          <ExpenseItem
            key={ex._id}
            expense={ex}
            members={members}
            canEdit={canEdit}
            onEdit={(row) => setEditing(row)}
            onDeleted={bump}
          />
        ))}
      </ul>

      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loadingMore ? "Loading…" : "Load more expenses"}
        </button>
      )}

      {editing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-lg">
            <EditExpenseForm
              expense={editing}
              groupId={groupId}
              members={members}
              currentUserId={currentUserId}
              onSuccess={() => {
                setEditing(null);
                bump();
              }}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}
    </>
  );
}
