
import { API_URL } from "../config/api";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  LockKeyhole,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/api/users/login`,
        {
          email: email.trim().toLowerCase(),
          password,
        }
      );

      const { accessToken, user } = response.data;

      if (!accessToken || !user) {
        throw new Error("Login response is incomplete.");
      }

      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("user", JSON.stringify(user));

      window.dispatchEvent(new Event("authChanged"));

      navigate("/dashboard");
    } catch (error) {
      console.error("Login error:", error);

      setError(
        error.response?.data?.message ||
        error.message ||
        "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d18] px-4 py-10 text-white">

      {/* BACKGROUND EFFECTS */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-green-400/[0.07] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-emerald-400/[0.06] blur-3xl" />

      <div className="relative z-10 w-full max-w-md">

        {/* BRAND */}
        <Link
          to="/dashboard"
          className="mb-8 flex items-center justify-center gap-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-400 text-[#07120c] shadow-lg shadow-green-400/20">
            <Activity size={26} strokeWidth={2.8} />
          </div>

          <div>
            <p className="display-font text-2xl font-black tracking-tight">
              KRIKBUZZ<span className="text-green-400">.</span>
            </p>
            <p className="text-[9px] font-bold tracking-[0.25em] text-slate-500">
              LIVE CRICKET CENTRE
            </p>
          </div>
        </Link>

        {/* LOGIN CARD */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#101827]/95 p-7 shadow-2xl shadow-black/30 sm:p-9">

          <div className="mb-8">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/[0.07] px-3 py-1.5 text-[10px] font-bold tracking-widest text-green-400">
              <ShieldCheck size={13} />
              FAN ACCOUNT ACCESS
            </div>

            <h1 className="display-font text-3xl font-black tracking-tight">
              Welcome Back
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Sign in to follow the action and join the cricket community.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/[0.07] p-3 text-sm leading-5 text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">

            {/* EMAIL */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-xs font-bold text-slate-300"
              >
                Email Address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#080d18] px-4 transition focus-within:border-green-400/50">
                <Mail size={17} className="shrink-0 text-slate-500" />

                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold text-slate-300"
                >
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-green-400 transition hover:text-green-300"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#080d18] px-4 transition focus-within:border-green-400/50">
                <LockKeyhole size={17} className="shrink-0 text-slate-500" />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="shrink-0 text-slate-500 transition hover:text-white"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-400 py-3.5 text-sm font-extrabold text-[#07120c] shadow-lg shadow-green-400/10 transition hover:-translate-y-0.5 hover:bg-green-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <ArrowRight size={17} />}
            </button>

          </form>

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.07]" />
            <span className="text-[9px] font-bold tracking-widest text-slate-600">
              NEW TO KRIKBUZZ?
            </span>
            <div className="h-px flex-1 bg-white/[0.07]" />
          </div>

          <p className="text-center text-sm text-slate-400">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-bold text-green-400 transition hover:text-green-300"
            >
              Create Account
            </Link>
          </p>
        </div>

        <p className="mt-7 text-center text-[10px] tracking-wide text-slate-600">
          KRIKBUZZ LIVE · EVERY BALL. EVERY MOMENT.
        </p>
      </div>
    </div>
  );
}

export default Login;
