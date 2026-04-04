import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { groupsApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import BalanceSummary from "../components/balance/BalanceSummary";
import ActivityLogList from "../components/activity/ActivityLogList";
import GroupFinanceSection from "../components/expenses/GroupFinanceSection";
import SettlementForm from "../components/settlements/SettlementForm";

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [membershipStatus, setMembershipStatus] = useState("active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [finVersion, setFinVersion] = useState(0);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api(`/api/groups/${groupId}`);
      setGroup(data.group);
      setMembershipStatus(data.membershipStatus ?? "active");
    } catch (e) {
      if (e.status === 403 || e.status === 404) {
        setError(e.message || "Group not found");
      } else {
        setError(e.message || "Failed to load");
      }
      setGroup(null);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const addByEmail = async (e) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;
    setBusy(true);
    setError("");
    try {
      const found = await api(
        `/api/users/lookup?email=${encodeURIComponent(email)}`
      );
      await api(`/api/groups/${groupId}/members`, {
        method: "POST",
        body: JSON.stringify({ userId: found.id }),
      });
      setInviteEmail("");
      await load();
      setFinVersion((v) => v + 1);
    } catch (e) {
      setError(e.message || "Could not add member");
    } finally {
      setBusy(false);
    }
  };

  const removeMember = async (memberId) => {
    if (!window.confirm("Remove this person from the group?")) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/groups/${groupId}/members/${memberId}`, {
        method: "DELETE",
      });
      await load();
      setFinVersion((v) => v + 1);
    } catch (e) {
      setError(e.message || "Could not remove");
    } finally {
      setBusy(false);
    }
  };

  const leaveGroup = async () => {
    if (!window.confirm("Leave this group? You won’t be able to add expenses."))
      return;
    setBusy(true);
    setError("");
    try {
      await groupsApi.leave(groupId);
      navigate("/dashboard");
    } catch (e) {
      setError(e.message || "Could not leave group");
    } finally {
      setBusy(false);
    }
  };

  const deleteGroup = async () => {
    if (!window.confirm("Delete this group permanently?")) return;
    setBusy(true);
    try {
      await api(`/api/groups/${groupId}`, { method: "DELETE" });
      navigate("/dashboard");
    } catch (e) {
      setError(e.message || "Could not delete");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <p className="text-sm text-slate-500">Loading group…</p>
    );
  }

  if (error && !group) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}{" "}
        <Link to="/dashboard" className="font-medium text-[#1CC29F] underline">
          Back to groups
        </Link>
      </div>
    );
  }

  const members = group?.members ?? [];
  const myId = user?.id != null ? String(user.id) : "";
  const readOnly = membershipStatus === "left";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="text-sm font-medium text-[#1CC29F] hover:underline"
          >
            ← Groups
          </Link>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">{group?.name}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {!readOnly && (
            <button
              type="button"
              onClick={leaveGroup}
              disabled={busy}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Leave group
            </button>
          )}
          <button
            type="button"
            onClick={deleteGroup}
            disabled={busy}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            Delete group
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {error}
        </p>
      )}

      <BalanceSummary
        groupId={groupId}
        currentUserId={myId}
        refreshKey={finVersion}
      />

      {!readOnly && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            Record settlement
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Log a payment you made toward a balance in this group.
          </p>
          <div className="mt-4">
            <SettlementForm
              groupId={groupId}
              members={members}
              currentUserId={myId}
              onSuccess={() => setFinVersion((v) => v + 1)}
            />
          </div>
        </section>
      )}

      <GroupFinanceSection
        groupId={groupId}
        members={members}
        currentUserId={myId}
        finVersion={finVersion}
        readOnly={readOnly}
        onFinancesChanged={() => setFinVersion((v) => v + 1)}
      />

      <ActivityLogList groupId={groupId} refreshKey={finVersion} />

      {!readOnly && (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">Add people</h3>
        <p className="mt-1 text-sm text-slate-500">
          Enter their Splitwise account email. They must already be registered.
        </p>
        <form onSubmit={addByEmail} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="friend@example.com"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1CC29F] focus:ring-2 focus:ring-[#1CC29F]/20"
          />
          <button
            type="submit"
            disabled={busy || !inviteEmail.trim()}
            className="rounded-lg bg-[#1CC29F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#18a889] disabled:opacity-50"
          >
            Add to group
          </button>
        </form>
      </section>
      )}

      <section>
        <h3 className="mb-3 text-base font-semibold text-slate-900">Members</h3>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {members.length === 0 ? (
            <li className="px-4 py-6 text-sm text-slate-500">No members.</li>
          ) : (
            members.map((m) => {
              const mid = String(m.id);
              const isMe = myId && mid === myId;
              const label =
                m.name?.trim() ||
                m.email ||
                mid.slice(-6);
              return (
                <li
                  key={mid}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {label}
                      {isMe && (
                        <span className="ml-2 text-xs font-normal text-[#1CC29F]">
                          (you)
                        </span>
                      )}
                    </div>
                    {m.email && (
                      <div className="text-xs text-slate-500">{m.email}</div>
                    )}
                  </div>
                  {!readOnly && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeMember(mid)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-red-600 disabled:opacity-50"
                  >
                    Remove
                  </button>
                  )}
                </li>
              );
            })
          )}
        </ul>
      </section>
    </div>
  );
}
