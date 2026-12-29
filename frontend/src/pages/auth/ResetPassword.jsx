import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";

import api from "../../api/axios";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid or missing reset token. Please request a new reset link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/reset-password", {
        token,
        new_password: password,
      });
      if (response.data?.success) {
        setMessage(response.data.message || "Password reset successful.");
      } else {
        setError(response.data?.message || "Unable to reset password.");
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to reset password. The link may have expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080b18] px-4 py-12 text-[#f8fafc] selection:bg-[#8057ff]/40 selection:text-white">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#8057ff]/25 via-[#27d9e8]/10 to-transparent blur-3xl" />

      <div className="relative w-full max-w-md">
        <Link
          to="/"
          className="mb-8 flex items-center justify-center gap-2.5 text-white"
          aria-label="ViralFlow home"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white shadow-lg shadow-[#8057ff]/30">
            <Sparkles size={20} />
          </span>
          <span className="text-xl font-bold tracking-tight">
            Viral<span className="text-[#27d9e8]">Flow</span>
          </span>
        </Link>

        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#10162a]/85 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8057ff]/30 bg-gradient-to-br from-[#8057ff]/25 to-[#27d9e8]/20 text-[#27d9e8]">
              {message ? <CheckCircle2 size={26} /> : <Lock size={26} />}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {message ? "Password updated" : "Set a new password"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#9aa7bd]">
              {message
                ? "Your password has been reset. You can now sign in with your new password."
                : "Choose a strong password of at least 8 characters for your ViralFlow account."}
            </p>
          </div>

          {message && (
            <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-300">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          {!message ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#9aa7bd]"
                >
                  New password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa7bd]"
                    size={18}
                  />
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-white/10 bg-[#080b18]/80 py-3 pl-11 pr-4 text-sm text-white placeholder-[#64748b] outline-none transition focus:border-[#8057ff] focus:ring-2 focus:ring-[#8057ff]/30"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#9aa7bd]"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa7bd]"
                    size={18}
                  />
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xl border border-white/10 bg-[#080b18]/80 py-3 pl-11 pr-4 text-sm text-white placeholder-[#64748b] outline-none transition focus:border-[#8057ff] focus:ring-2 focus:ring-[#8057ff]/30"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8057ff] to-[#27d9e8] py-3 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={17} />
                    Updating password...
                  </>
                ) : (
                  "Update password"
                )}
              </button>
            </form>
          ) : (
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8057ff] to-[#27d9e8] py-3 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95"
            >
              Go to Login
            </Link>
          )}

          <div className="mt-6 border-t border-white/10 pt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#27d9e8] transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
