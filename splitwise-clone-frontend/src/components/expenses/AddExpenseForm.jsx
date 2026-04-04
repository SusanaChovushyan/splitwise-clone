import { useEffect, useMemo, useState } from "react";
import { expensesApi } from "../../services/api";

function formatInputDate(d) {
  if (!d) return "";
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return "";
  return x.toISOString().slice(0, 10);
}

const emptyErrors = () => ({
  amount: "",
  description: "",
  paidBy: "",
  participants: "",
  splitType: "",
  splits: "",
  form: "",
});

export default function AddExpenseForm({
  groupId,
  members = [],
  currentUserId,
  onSuccess,
  onCancel,
  mode = "add",
  initialExpense = null,
  expenseId = null,
}) {
  const memberOptions = useMemo(
    () =>
      members.map((m) => ({
        id: String(m.id),
        label: m.name?.trim() || m.email || String(m.id).slice(-6),
        email: m.email || "",
      })),
    [members]
  );

  const defaultPaidBy = currentUserId
    ? String(currentUserId)
    : memberOptions[0]?.id ?? "";

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState(defaultPaidBy);
  const [participantIds, setParticipantIds] = useState(() =>
    memberOptions.length ? memberOptions.map((m) => m.id) : []
  );
  const [splitType, setSplitType] = useState("equal");
  const [customSplits, setCustomSplits] = useState({});
  const [date, setDate] = useState(() => formatInputDate(new Date()));
  const [errors, setErrors] = useState(emptyErrors);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (mode === "edit") return;
    setParticipantIds((prev) =>
      prev.length || !memberOptions.length ? prev : memberOptions.map((m) => m.id)
    );
  }, [memberOptions, mode]);

  useEffect(() => {
    if (mode !== "edit" || !initialExpense) return;
    setAmount(String(initialExpense.amount ?? ""));
    setDescription(initialExpense.description ?? "");
    setPaidBy(String(initialExpense.paidBy?._id ?? initialExpense.paidBy ?? ""));
    const p = (initialExpense.participants || []).map((x) =>
      String(x.userId?._id ?? x.userId ?? x._id ?? x)
    );
    setParticipantIds(p.length ? p : memberOptions.map((m) => m.id));
    setSplitType(initialExpense.splitType || "equal");
    setDate(
      formatInputDate(initialExpense.date) || formatInputDate(new Date())
    );
    const cs = {};
    (initialExpense.splits || []).forEach((s) => {
      const uid = String(s.userId?._id ?? s.userId);
      cs[uid] = String(s.amount ?? "");
    });
    setCustomSplits(cs);
  }, [mode, initialExpense, memberOptions]);

  useEffect(() => {
    if (splitType !== "custom" || !participantIds.length) return;
    setCustomSplits((prev) => {
      const next = { ...prev };
      participantIds.forEach((id) => {
        if (next[id] === undefined) next[id] = prev[id] ?? "";
      });
      Object.keys(next).forEach((k) => {
        if (!participantIds.includes(k)) delete next[k];
      });
      return next;
    });
  }, [splitType, participantIds]);

  const validate = () => {
    const e = emptyErrors();
    let ok = true;
    const amt = parseFloat(amount, 10);
    if (!amount || Number.isNaN(amt) || amt <= 0) {
      e.amount = "Enter an amount greater than 0";
      ok = false;
    }
    if (!description.trim()) {
      e.description = "Description is required";
      ok = false;
    }
    if (!paidBy) {
      e.paidBy = "Select who paid";
      ok = false;
    }
    if (!participantIds.length) {
      e.participants = "Select at least one participant";
      ok = false;
    }
    if (!splitType) {
      e.splitType = "Choose split type";
      ok = false;
    }
    if (splitType === "custom") {
      let sum = 0;
      for (const pid of participantIds) {
        const v = parseFloat(customSplits[pid], 10);
        if (Number.isNaN(v) || v < 0) {
          e.splits = "Each split must be a non-negative number";
          ok = false;
          break;
        }
        sum += v;
      }
      if (ok && Math.abs(sum - amt) > 0.01) {
        e.splits = "Custom splits must add up to the total amount";
        ok = false;
      }
    }
    setErrors(e);
    return ok;
  };

  const buildPayload = () => {
    const amt = parseFloat(amount, 10);
    const payload = {
      groupId,
      amount: amt,
      description: description.trim(),
      paidBy,
      participants: participantIds,
      splitType,
      date: new Date(date).toISOString(),
    };
    if (splitType === "custom") {
      payload.splits = participantIds.map((pid) => ({
        userId: pid,
        amount: parseFloat(customSplits[pid], 10),
      }));
    } else {
      payload.splits = [];
    }
    return payload;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setSuccessMsg("");
    setErrors(emptyErrors());
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = buildPayload();
      if (mode === "edit" && expenseId) {
        await expensesApi.update(expenseId, payload);
        setSuccessMsg("Expense updated.");
        onSuccess?.();
      } else {
        await expensesApi.create(payload);
        setSuccessMsg("Expense added.");
        setAmount("");
        setDescription("");
        setPaidBy(defaultPaidBy);
        setParticipantIds(memberOptions.map((m) => m.id));
        setSplitType("equal");
        setCustomSplits({});
        setDate(formatInputDate(new Date()));
        onSuccess?.();
      }
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        form: err.message || "Something went wrong",
      }));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleParticipant = (id) => {
    const sid = String(id);
    setParticipantIds((prev) =>
      prev.includes(sid)
        ? prev.filter((x) => x !== sid)
        : [...prev, sid]
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {successMsg && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {successMsg}
        </p>
      )}
      {errors.form && (
        <p
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {errors.form}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Amount <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1CC29F] focus:outline-none focus:ring-2 focus:ring-[#1CC29F]/25"
            placeholder="0.00"
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-red-600">{errors.amount}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1CC29F] focus:outline-none focus:ring-2 focus:ring-[#1CC29F]/25"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Description <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#1CC29F] focus:outline-none focus:ring-2 focus:ring-[#1CC29F]/25"
          placeholder="Dinner, rent, …"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-600">{errors.description}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Paid by <span className="text-red-500">*</span>
        </label>
        <select
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#1CC29F] focus:outline-none focus:ring-2 focus:ring-[#1CC29F]/25"
        >
          <option value="">Select member</option>
          {memberOptions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
              {m.email ? ` (${m.email})` : ""}
            </option>
          ))}
        </select>
        {errors.paidBy && (
          <p className="mt-1 text-xs text-red-600">{errors.paidBy}</p>
        )}
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700">
          Split between <span className="text-red-500">*</span>
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          {memberOptions.map((m) => (
            <label
              key={m.id}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm has-[:checked]:border-[#1CC29F] has-[:checked]:bg-[#1CC29F]/10"
            >
              <input
                type="checkbox"
                checked={participantIds.includes(m.id)}
                onChange={() => toggleParticipant(m.id)}
                className="rounded border-slate-300 text-[#1CC29F] focus:ring-[#1CC29F]"
              />
              {m.label}
            </label>
          ))}
        </div>
        {errors.participants && (
          <p className="mt-1 text-xs text-red-600">{errors.participants}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Split type <span className="text-red-500">*</span>
        </label>
        <div className="mt-2 flex gap-4">
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="splitType"
              checked={splitType === "equal"}
              onChange={() => setSplitType("equal")}
              className="text-[#1CC29F] focus:ring-[#1CC29F]"
            />
            Equally
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="splitType"
              checked={splitType === "custom"}
              onChange={() => setSplitType("custom")}
              className="text-[#1CC29F] focus:ring-[#1CC29F]"
            />
            Custom amounts
          </label>
        </div>
        {errors.splitType && (
          <p className="mt-1 text-xs text-red-600">{errors.splitType}</p>
        )}
      </div>

      {splitType === "custom" && (
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="mb-2 text-xs font-medium text-slate-600">
            Amount per person (must sum to total)
          </p>
          <div className="space-y-2">
            {participantIds.map((pid) => {
              const mo = memberOptions.find((m) => m.id === pid);
              return (
                <div key={pid} className="flex items-center gap-2">
                  <span className="w-32 shrink-0 truncate text-sm text-slate-700">
                    {mo?.label ?? pid}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={customSplits[pid] ?? ""}
                    onChange={(e) =>
                      setCustomSplits((prev) => ({
                        ...prev,
                        [pid]: e.target.value,
                      }))
                    }
                    className="flex-1 rounded border border-slate-200 px-2 py-1 text-sm"
                  />
                </div>
              );
            })}
          </div>
          {errors.splits && (
            <p className="mt-2 text-xs text-red-600">{errors.splits}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#1CC29F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#18a889] disabled:opacity-50"
        >
          {submitting
            ? "Saving…"
            : mode === "edit"
              ? "Save changes"
              : "Add expense"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
