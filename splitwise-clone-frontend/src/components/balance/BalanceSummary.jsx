import { useCallback, useEffect, useMemo, useState } from "react";
import { groupFinanceApi } from "../../services/api";

const EPS = 0.005;

function nameForEdge(from, to, balances) {
  const findName = (id) => {
    const b = balances.find(
      (x) => String(x.userId?._id ?? x.userId) === String(id)
    );
    if (!b) return String(id).slice(-6);
    return (
      (b.name && b.name.trim()) ||
      b.email ||
      String(id).slice(-6)
    );
  };
  return { fromName: findName(from), toName: findName(to) };
}

export default function BalanceSummary({ groupId, currentUserId, refreshKey = 0 }) {
  const [balances, setBalances] = useState([]);
  const [simplifiedDebts, setSimplifiedDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    setError("");
    try {
      const data = await groupFinanceApi.balances(groupId);
      const raw = data.balances || [];
      setBalances(
        raw.filter((b) => Math.abs(Number(b.balance)) > EPS)
      );
      const simp = data.simplifiedDebts || [];
      setSimplifiedDebts(
        simp.filter((e) => Math.abs(Number(e.amount)) > EPS)
      );
    } catch (e) {
      setError(e.message || "Failed to load balances");
      setBalances([]);
      setSimplifiedDebts([]);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const settlementLines = useMemo(() => {
    if (!simplifiedDebts.length || !balances.length) return [];
    return simplifiedDebts.map((e) => {
      const { fromName, toName } = nameForEdge(
        e.from,
        e.to,
        balances
      );
      return {
        fromName,
        toName,
        amount: Number(e.amount),
      };
    });
  }, [simplifiedDebts, balances]);

  const myId = currentUserId != null ? String(currentUserId) : "";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-base font-semibold text-slate-900">Balances</h3>
      <p className="mt-1 text-xs text-slate-500">
        Positive = overall owed to that person in this group.
      </p>

      {loading && (
        <p className="mt-4 text-sm text-slate-500">Loading balances…</p>
      )}
      {error && (
        <p className="mt-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {balances.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No non-zero balances in this group.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {balances.map((b) => {
                const uid = String(b.userId?._id ?? b.userId);
                const isMe = myId && uid === myId;
                const val = Number(b.balance);
                const pos = val > EPS;
                const neg = val < -EPS;
                return (
                  <li
                    key={uid}
                    className={`flex items-center justify-between py-3 text-sm ${
                      isMe ? "font-medium" : ""
                    }`}
                  >
                    <span className="text-slate-800">
                      {(b.name && b.name.trim()) || b.email || uid.slice(-6)}
                      {isMe && (
                        <span className="ml-2 text-xs text-[#1CC29F]">(you)</span>
                      )}
                    </span>
                    <span
                      className={
                        pos
                          ? "text-emerald-600"
                          : neg
                            ? "text-red-600"
                            : "text-slate-500"
                      }
                    >
                      {pos ? "+" : ""}
                      ${val.toFixed(2)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {settlementLines.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h4 className="text-sm font-semibold text-slate-800">
                Suggested settlements
              </h4>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {settlementLines.map((s, i) => (
                  <li key={`${s.fromName}-${s.toName}-${i}`}>
                    <span className="font-medium text-slate-800">
                      {s.fromName}
                    </span>{" "}
                    pays{" "}
                    <span className="font-semibold text-[#1CC29F]">
                      ${s.amount.toFixed(2)}
                    </span>{" "}
                    to{" "}
                    <span className="font-medium text-slate-800">{s.toName}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
