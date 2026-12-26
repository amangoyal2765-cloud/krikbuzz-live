import { API_URL } from "../config/api";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!email) {
      setError("Email address is missing. Please request a new OTP.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/api/users/verify-otp`,
        {
          email,
          otp,
        }
      );

      navigate("/reset-password", {
        state: {
          email,
          resetToken: response.data.resetToken,
        },
      });
    } catch (error) {
      console.error("OTP verification error:", error);

      setError(
        error.response?.data?.message ||
          "OTP verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-white">
        <h1 className="text-3xl font-bold text-center">
          Verify OTP
        </h1>

        <p className="mt-3 text-center text-slate-400">
          Enter the 6-digit OTP sent to your registered email.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">
              One-Time Password
            </label>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, ""))
              }
              placeholder="Enter 6-digit OTP"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-center tracking-widest outline-none focus:border-green-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-500 py-3 font-semibold text-slate-950 hover:bg-green-400 disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm">
          <Link
            to="/forgot-password"
            className="text-green-400 hover:text-green-300"
          >
            Request a new OTP
          </Link>
        </p>
      </div>
    </div>
  );
}

export default VerifyOtp;
