import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user, loading, login, register } = useAuth();
  const [tab, setTab] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth({ status: "offline" }));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#1CC29F] border-t-transparent" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (tab === "login") await login(email, password);
      else await register(email, password);
    } catch (err) {
      const msg =
        err.body?.errors?.join?.(", ") ||
        err.body?.message ||
        err.message ||
        "Something went wrong";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4 md:px-10">
        <div className="flex items-center gap-2">
          <div className="logo-mark text-sm">S</div>
          <span className="text-lg font-semibold tracking-tight text-slate-800">
            Splitwise
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("login")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "login"
                ? "bg-slate-100 text-slate-900"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => setTab("signup")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "signup"
                ? "bg-[#1CC29F] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign up
          </button>
        </div>
      </header>

      <main className="relative">
        <div className="hero-bg pointer-events-none" aria-hidden />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-10 px-6 py-14 md:flex-row md:items-start md:py-20">
          <div className="max-w-lg flex-1">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-5xl">
              Split expenses,
              <span className="text-[#1CC29F]"> not friendships.</span>
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">
              Create groups, add people by email, and keep shared costs clear—
              the way millions do on Splitwise.
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-2 text-sm text-slate-600 ring-1 ring-slate-200">
              API status:{" "}
              <span className="font-semibold text-slate-900">
                {health?.status ?? "…"}
              </span>
            </p>
          </div>

          <div className="w-full max-w-md flex-shrink-0 rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
            <h2 className="text-lg font-semibold text-slate-900">
              {tab === "login" ? "Welcome back" : "Create an account"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {tab === "login"
                ? "Log in to see your groups."
                : "It’s free for splitting bills."}
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100"
                  role="alert"
                >
                  {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-[#1CC29F]/30 focus:border-[#1CC29F] focus:ring-2"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  autoComplete={
                    tab === "login" ? "current-password" : "new-password"
                  }
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none ring-[#1CC29F]/30 focus:border-[#1CC29F] focus:ring-2"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#1CC29F] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#18a889] disabled:opacity-60"
              >
                {submitting
                  ? "Please wait…"
                  : tab === "login"
                    ? "Log in"
                    : "Create account"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
