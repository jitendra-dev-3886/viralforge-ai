import { useContext, useState } from "react";
import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Settings, Sun } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const pageNames = {
    "/dashboard": "Dashboard",
    "/ai-studio": "AI Studio",
    "/projects": "Projects",
    "/brands": "Brands",
    "/generate": "Content generation",
    "/media": "Media library",
    "/voice": "Voice studio",
    "/render": "Render studio",
    "/settings": "Settings",
};

export default function Topbar({ onMenu }) {
    const { user, logout } = useContext(AuthContext);
    const { dark, setDark } = useTheme();
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const pageName = pageNames[location.pathname] || "Workspace";
    const initials = (user?.name || user?.email || "U")
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const handleLogout = async () => {
        setMenuOpen(false);
        const token = localStorage.getItem("token");
        logout();
        navigate("/login", { replace: true });
        if (token) {
            api.post("/auth/logout", {}, {
                headers: { Authorization: `Bearer ${token}` },
                timeout: 3000,
            }).catch(() => {});
        }
    };

    return (
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-white/10 dark:bg-[#080b18]/85 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <button type="button" onClick={onMenu} className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-[#9aa7bd] dark:hover:bg-white/10 lg:hidden" aria-label="Open navigation"><Menu size={22} /></button>
                <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-[#9aa7bd]">Workspace</p>
                <h1 className="truncate text-base font-semibold text-slate-900 dark:text-white sm:text-lg">{pageName}</h1>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
                <button type="button" className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-400 transition hover:border-[#8057ff]/40 dark:border-white/10 dark:bg-[#151d32] dark:text-[#9aa7bd] md:flex">
                    <Search size={15} />
                    <span>Search</span>
                    <kbd className="rounded border border-slate-200 px-1.5 text-[11px] dark:border-white/10">⌘K</kbd>
                </button>
                <button
                    type="button"
                    onClick={() => setDark(!dark)}
                    aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
                    title={dark ? "Switch to light mode" : "Switch to dark mode"}
                    className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-[#9aa7bd] dark:hover:bg-white/10 dark:hover:text-white"
                >
                    {dark ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button type="button" aria-label="Notifications" className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-[#9aa7bd] dark:hover:bg-white/10 dark:hover:text-white">
                    <Bell size={18} />
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#27d9e8]" />
                </button>

                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setMenuOpen((open) => !open)}
                        className="flex items-center gap-2 rounded-xl p-1.5 text-left transition hover:bg-slate-100 dark:hover:bg-white/10"
                        aria-expanded={menuOpen}
                        aria-label="Open account menu"
                    >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-xs font-bold text-white shadow-sm">{initials}</span>
                        <span className="hidden max-w-36 sm:block">
                            <span className="block truncate text-sm font-semibold text-slate-800 dark:text-white">{user?.name || "Account"}</span>
                            <span className="block truncate text-xs text-slate-500 dark:text-[#9aa7bd]">{user?.email || ""}</span>
                        </span>
                        <ChevronDown size={16} className="hidden text-slate-500 dark:text-[#9aa7bd] sm:block" />
                    </button>

                    {menuOpen && (
                        <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-2xl dark:border-white/10 dark:bg-[#151d32]">
                            <div className="border-b border-slate-100 px-4 py-3 dark:border-white/10">
                                <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">{user?.name || "Account"}</p>
                                <p className="truncate text-xs text-slate-500 dark:text-[#9aa7bd]">{user?.email || ""}</p>
                            </div>
                            <button type="button" onClick={() => navigate("/settings")} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:text-[#f8fafc] dark:hover:bg-white/5">
                                <Settings size={17} /> Account settings
                            </button>
                            <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                                <LogOut size={17} /> Log out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
