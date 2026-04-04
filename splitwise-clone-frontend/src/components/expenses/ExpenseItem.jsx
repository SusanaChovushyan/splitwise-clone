import { useState } from "react";
import { expensesApi } from "../../services/api";

function labelForUser(ref, members) {
  if (!ref) return "—";
  const id = String(ref._id ?? ref);
  const m = members.find((x) => String(x.id) === id);
  return m?.name?.trim() || m?.email || id.slice(-6);
}

function formatWhen(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ExpenseItem({
  expense,
  members,
  onEdit,
  onDeleted,
  canEdit = true,
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const id = expense._id ?? expense.id;
  const paid = labelForUser(expense.paidBy, members);
  const parts = (expense.participants || [])
    .map((p) => {
      const ref = p.userId ?? p;
      const amt =
        p.amount != null ? ` · $${Number(p.amount).toFixed(2)}` : "";
      return `${labelForUser(ref, members)}${amt}`;
    })
    .join(", ");

  const handleDelete = async () => {
    setError("");
    setDeleting(true);
    try {
      await expensesApi.remove(id);
      setShowConfirm(false);
      onDeleted?.();
    } catch (e) {
      setError(e.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <li className="border-b border-slate-100 px-4 py-4 last:border-0">
      {error && (
        <p className="mb-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-slate-900">
            {expense.description || "(no description)"}
          </div>
          <div className="mt-1 text-2xl font-bold text-[#1CC29F]">
            ${Number(expense.amount).toFixed(2)}
          </div>
          <div className="mt-2 space-y-0.5 text-xs text-slate-500">
            <div>Paid by {paid}</div>
            <div>Split: {expense.splitType} · {parts}</div>
            <div>{formatWhen(expense.date)}</div>
          </div>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onEdit?.(expense)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              disabled={deleting}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h4 className="text-base font-semibold text-slate-900">
              Delete expense?
            </h4>
            <p className="mt-2 text-sm text-slate-600">
              This cannot be undone. Balances will be updated.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
