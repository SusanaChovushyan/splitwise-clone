import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { groupsApi } from "../services/api";

export default function DashboardPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [extraEmails, setExtraEmails] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api("/api/groups");
      setGroups(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || "Failed to load groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createGroup = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError("");
    try {
      const emails = extraEmails
        .split(/[,;\s]+/)
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean);
      const memberIds = [];
      for (const email of emails) {
        const found = await api(
          `/api/users/lookup?email=${encodeURIComponent(email)}`
        );
        memberIds.push(found.id);
      }
      await groupsApi.create({
        name: name.trim(),
        ...(memberIds.length ? { members: memberIds } : {}),
      });
      setName("");
      setExtraEmails("");
      await load();
    } catch (err) {
      setError(err.message || "Could not create group");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Start a new group
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Trips, apartments, dinners—add a name and go.
        </p>
        <form onSubmit={createGroup} className="mt-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekend Trip"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1CC29F] focus:ring-2 focus:ring-[#1CC29F]/20"
            />
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="rounded-lg bg-[#1CC29F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#18a889] disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create group"}
            </button>
          </div>
          <input
            type="text"
            value={extraEmails}
            onChange={(e) => setExtraEmails(e.target.value)}
            placeholder="Optional: friend@mail.com, other@mail.com"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1CC29F] focus:ring-2 focus:ring-[#1CC29F]/20"
          />
        </form>
        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Your groups
        </h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading groups…</p>
        ) : groups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-500">
            No groups yet. Create one above.
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups.map((g) => (
              <li key={String(g.id)}>
                <Link
                  to={`/groups/${g.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#1CC29F]/40 hover:shadow-md"
                >
                  <div className="font-semibold text-slate-900">{g.name}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {Array.isArray(g.members) ? g.members.length : 0} members
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
