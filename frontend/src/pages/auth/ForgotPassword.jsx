import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import api from "../../api/axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post("/auth/forgot-password", { email });
      setMessage(
        response.data?.message ||
          "If the email exists, a reset link has been sent."
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to send reset link. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080b18] px-4 py-12 text-[#f8fafc] selection:bg-[#8057ff]/40 selection:text-white">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#8057ff]/25 via-[#27d9e8]/10 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-0 h-[360px] w-[520px] rounded-full bg-[#27d9e8]/10 blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Brand */}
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

        {/* Card */}
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#10162a]/85 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8057ff]/30 bg-gradient-to-br from-[#8057ff]/25 to-[#27d9e8]/20 text-[#27d9e8]">
              {message ? <CheckCircle2 size={26} /> : <Mail size={26} />}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {message ? "Check your inbox" : "Reset your password"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#9aa7bd]">
              {message
                ? `We sent recovery instructions for ${email}. Please check your spam folder if you don't see it within a minute.`
                : "Enter your registered email address and we'll send you a secure password reset link."}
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
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#9aa7bd]"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa7bd]"
                    size={18}
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-[#080b18]/80 py-3 pl-11 pr-4 text-sm text-white placeholder-[#64748b] outline-none transition focus:border-[#8057ff] focus:ring-2 focus:ring-[#8057ff]/30"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8057ff] to-[#27d9e8] py-3 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={17} />
                    Sending reset link...
                  </>
                ) : (
                  "Send reset link"
                )}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMessage("");
                setError("");
              }}
              className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Try another email
            </button>
          )}

          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-[#9aa7bd]">
            <ShieldCheck size={14} className="text-[#27d9e8]" />
            Reset links expire automatically after 1 hour.
          </div>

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
