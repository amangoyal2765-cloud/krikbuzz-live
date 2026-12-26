
import { API_URL } from "../config/api";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

function Signup() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const { name, email, password, confirmPassword } = formData;

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/api/users/register`,
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role: "fan",
        }
      );

      if (response.data.success) {
        navigate("/login", {
          state: {
            message: "Account created successfully. Please log in.",
          },
        });
      } else {
        setError(response.data.message || "Registration failed.");
      }
    } catch (err) {
      console.error("Signup error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to create account. Please try again."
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

        {/* BACK LINK */}
        <Link
          to="/"
          className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-white"
        >
          <ArrowLeft size={15} />
          Back to Home
        </Link>

        {/* BRAND */}
        <Link
          to="/"
          className="mb-7 flex items-center justify-center gap-3"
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

        {/* SIGNUP CARD */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#101827]/95 p-7 shadow-2xl shadow-black/30 sm:p-9">

          <div className="mb-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/[0.07] px-3 py-1.5 text-[10px] font-bold tracking-widest text-green-400">
              <ShieldCheck size={13} />
              JOIN THE COMMUNITY
            </div>

            <h1 className="display-font text-3xl font-black tracking-tight">
              Create Account
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Join Krikbuzz and experience every moment of live cricket.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/[0.07] p-3 text-sm leading-5 text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* NAME */}
            <div>
              <label
                htmlFor="signup-name"
                className="mb-2 block text-xs font-bold text-slate-300"
              >
                Full Name
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#080d18] px-4 transition focus-within:border-green-400/50">
                <UserRound size={17} className="shrink-0 text-slate-500" />

                <input
                  id="signup-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600"
                />
              </div>
            </div>

            {/* EMAIL */}
            <div>
              <label
                htmlFor="signup-email"
                className="mb-2 block text-xs font-bold text-slate-300"
              >
                Email Address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#080d18] px-4 transition focus-within:border-green-400/50">
                <Mail size={17} className="shrink-0 text-slate-500" />

                <input
                  id="signup-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="signup-password"
                className="mb-2 block text-xs font-bold text-slate-300"
              >
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#080d18] px-4 transition focus-within:border-green-400/50">
                <LockKeyhole size={17} className="shrink-0 text-slate-500" />

                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  required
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

              <p className="mt-2 text-[10px] text-slate-600">
                Minimum 6 characters.
              </p>
            </div>

            {/* CONFIRM PASSWORD */}
            <div>
              <label
                htmlFor="signup-confirm-password"
                className="mb-2 block text-xs font-bold text-slate-300"
              >
                Confirm Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#080d18] px-4 transition focus-within:border-green-400/50">
                <LockKeyhole size={17} className="shrink-0 text-slate-500" />

                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  required
                  className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="shrink-0 text-slate-500 transition hover:text-white"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-400 py-3.5 text-sm font-extrabold text-[#07120c] shadow-lg shadow-green-400/10 transition hover:-translate-y-0.5 hover:bg-green-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating Account..." : "Create Account"}
              {!loading && <ArrowRight size={17} />}
            </button>

          </form>

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.07]" />
            <span className="text-[9px] font-bold tracking-widest text-slate-600">
              ALREADY A MEMBER?
            </span>
            <div className="h-px flex-1 bg-white/[0.07]" />
          </div>

          <p className="text-center text-sm text-slate-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-green-400 transition hover:text-green-300"
            >
              Sign In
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

export default Signup;
