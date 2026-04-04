import AddExpenseForm from "./AddExpenseForm";

export default function EditExpenseForm({
  expense,
  groupId,
  members,
  currentUserId,
  onSuccess,
  onCancel,
}) {
  if (!expense) return null;
  const expenseId = expense._id ?? expense.id;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold text-slate-900">Edit expense</h3>
      <AddExpenseForm
        mode="edit"
        groupId={groupId}
        members={members}
        currentUserId={currentUserId}
        initialExpense={expense}
        expenseId={expenseId}
        onSuccess={onSuccess}
        onCancel={onCancel}
      />
    </div>
  );
}
