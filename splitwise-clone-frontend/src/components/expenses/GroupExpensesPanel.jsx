import { useCallback, useEffect, useState } from "react";
import { expensesApi } from "../../services/api";
import AddExpenseForm from "./AddExpenseForm";
import EditExpenseForm from "./EditExpenseForm";
import ExpenseItem from "./ExpenseItem";

export default function GroupExpensesPanel({
  groupId,
  members,
  currentUserId,
  onFinancesChanged,
}) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    setError("");
    try {
      const data = await expensesApi.listByGroup(groupId);
      setExpenses(data.expenses || []);
    } catch (e) {
      setError(e.message || "Could not load expenses");
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  const bump = () => {
    load();
    onFinancesChanged?.();
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-base font-semibold text-slate-900">Add expense</h3>
      <div className="mt-4">
        <AddExpenseForm
          groupId={groupId}
          members={members}
          currentUserId={currentUserId}
          onSuccess={bump}
        />
      </div>

      <h3 className="mb-3 mt-10 text-base font-semibold text-slate-900">
        Expenses
      </h3>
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
            onEdit={(row) => setEditing(row)}
            onDeleted={bump}
          />
        ))}
      </ul>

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
    </section>
  );
}
