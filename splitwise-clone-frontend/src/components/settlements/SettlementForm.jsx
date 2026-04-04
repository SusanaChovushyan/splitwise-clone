import { useState } from "react";
import { settlementsApi } from "../../services/api";

export default function SettlementForm({
  groupId,
  members,
  currentUserId,
  onSuccess,
  disabled = false,
}) {
  const [toUserId, setToUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const others = (members || []).filter(
    (m) => String(m.id) !== String(currentUserId)
  );

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const amt = parseFloat(amount, 10);
    if (!toUserId) {
      setError("Choose who receives the payment");
      return;
    }
    if (!amount || Number.isNaN(amt) || amt <= 0) {
      setError("Enter a valid amount");
      return;
    }
    setSubmitting(true);
    try {
      await settlementsApi.create({
        groupId,
        fromUser: currentUserId,
        toUser: toUserId,
        amount: amt,
      });
      setAmount("");
      setToUserId("");
      onSuccess?.();
    } catch (err) {
      setError(err.message || "Settlement failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (disabled) {
    return (
      <p className="text-sm text-slate-500">
        You can&apos;t record settlements for this group.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-slate-600">
          Pay to
        </label>
        <select
          value={toUserId}
          onChange={(e) => setToUserId(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="">Select member</option>
          {others.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name?.trim() || m.email || m.id}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600">
          Amount
        </label>
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          placeholder="0.00"
        />
      </div>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting || others.length === 0}
        className="w-full rounded-lg bg-[#1CC29F] py-2 text-sm font-semibold text-white hover:bg-[#18a889] disabled:opacity-50"
      >
        {submitting ? "Recording…" : "Record settlement"}
      </button>
    </form>
  );
}
