import AddExpenseForm from "./AddExpenseForm";
import ExpenseHistoryList from "./ExpenseHistoryList";

/**
 * Example parent: add expense + paginated expense history (GET /api/expenses/:groupId).
 */
export default function GroupFinanceSection({
  groupId,
  members,
  currentUserId,
  onFinancesChanged,
  finVersion,
  readOnly = false,
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      {!readOnly ? (
        <>
          <h3 className="text-base font-semibold text-slate-900">Add expense</h3>
          <div className="mt-4">
            <AddExpenseForm
              groupId={groupId}
              members={members}
              currentUserId={currentUserId}
              onSuccess={() => onFinancesChanged?.()}
            />
          </div>
        </>
      ) : (
        <p className="text-sm text-amber-800">
          You left this group. Past expenses are shown below; you can&apos;t add or
          edit.
        </p>
      )}

      <h3 className="mb-3 mt-10 text-base font-semibold text-slate-900">
        Expense history
      </h3>
      <ExpenseHistoryList
        groupId={groupId}
        members={members}
        currentUserId={currentUserId}
        refreshKey={finVersion}
        onFinancesChanged={onFinancesChanged}
        canEdit={!readOnly}
      />
    </section>
  );
}
