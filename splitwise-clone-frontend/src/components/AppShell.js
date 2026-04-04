import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationsList from "./notifications/NotificationsList";

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const title = location.pathname.startsWith("/groups/")
    ? "Group"
    : "Dashboard";

  return (
    <div className="flex min-h-screen bg-[#f6f6f6]">
      <aside className="flex w-56 flex-shrink-0 flex-col border-r border-slate-200 bg-[#3d3d3d] text-white">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-4">
          <div className="logo-mark !bg-[#1CC29F] text-xs shadow-none">S</div>
          <span className="font-semibold tracking-tight">Splitwise</span>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-2">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `rounded-md px-3 py-2 text-sm font-medium ${
                isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            Groups
          </NavLink>
        </nav>
        <div className="border-t border-white/10 p-3">
          <p className="truncate text-xs text-slate-400" title={user?.email}>
            {user?.email}
          </p>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-2 w-full rounded-md border border-white/20 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
            <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
            <div className="flex items-center gap-3">
              {user?.id != null && (
                <NotificationsList userId={String(user.id)} />
              )}
              <Link
                to="/dashboard"
                className="text-sm font-medium text-[#1CC29F] hover:underline"
              >
                My groups
              </Link>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-4xl">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
