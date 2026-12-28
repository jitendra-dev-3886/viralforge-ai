import { Link } from "react-router-dom";
import { Check, Moon, Sparkles, Sun, WandSparkles, Film } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import "./auth-layout.css";

const workflow = [
  { label: "AI Studio Brief", icon: WandSparkles },
  { label: "Scenes & Voiceover", icon: Film },
  { label: "Ready to Publish", icon: Check },
];

export default function AuthLayout({ children, mode = "login" }) {
  const isRegister = mode === "register";
  const { dark, setDark } = useTheme();

  return (
    <main className={`${dark ? "dark" : ""} relative grid min-h-screen bg-[#080b18] text-[#f8fafc] lg:grid-cols-2`}>
      {/* Left cinematic brand panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-gradient-to-br from-[#080b18] via-[#10162a] to-[#1a1438] p-10 lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#8057ff]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#27d9e8]/15 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-white" aria-label="ViralFlow home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white shadow-lg shadow-[#8057ff]/30">
              <Sparkles size={18} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Viral<span className="text-[#27d9e8]">Flow</span>
            </span>
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-[#27d9e8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#27d9e8]" /> AI Studio Online
          </span>
        </div>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a78bfa]">
            One Workspace · Endless Content
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white">
            {isRegister
              ? "Turn one idea into a full content pipeline."
              : "Your AI creative studio is ready when you are."}
          </h1>
          <p className="mt-4 text-base leading-7 text-[#9aa7bd]">
            Plan, script, generate visuals, add natural voiceover, and schedule content across your channels from one studio.
          </p>

          <div className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-[#151d32]/80 p-5 backdrop-blur">
            {workflow.map(({ label, icon: Icon }, index) => (
              <div key={label} className="flex items-center gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff]/25 to-[#27d9e8]/20 text-[#27d9e8]">
                  <Icon size={17} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">Step 0{index + 1}</p>
                  <p className="text-sm font-medium text-white">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-[#64748b]">
          © {new Date().getFullYear()} ViralFlow · AI-Powered Social Content Creation Studio
        </p>
      </section>

      {/* Right form panel */}
      <section className={`relative flex flex-col justify-between p-6 sm:p-10 ${dark ? "bg-[#080b18] text-white" : "bg-[#f4f6fb] text-slate-900"}`}>
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 lg:invisible" aria-label="ViralFlow home">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white">
              <Sparkles size={16} />
            </span>
            <span className="text-base font-bold">
              Viral<span className="text-[#8057ff]">Flow</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setDark(!dark)}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className={`rounded-xl border p-2 transition ${
              dark
                ? "border-white/10 bg-[#10162a] text-[#9aa7bd] hover:text-white"
                : "border-slate-200 bg-white text-slate-600 hover:text-slate-900"
            }`}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">{children}</div>

        <p className={`text-center text-xs ${dark ? "text-[#64748b]" : "text-slate-400"}`}>
          © {new Date().getFullYear()} ViralFlow · <a href="#privacy" className="hover:underline">Privacy</a> · <a href="#terms" className="hover:underline">Terms</a>
        </p>
      </section>
    </main>
  );
}
