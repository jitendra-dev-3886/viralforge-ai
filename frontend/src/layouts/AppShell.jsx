import { useContext, useState } from "react";
import { Navigate, NavLink, Outlet } from "react-router-dom";
import { Image, LayoutDashboard, Menu, Sparkles, Workflow } from "lucide-react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { AuthContext } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const mobileNav = [
    { label: "Home", path: "/dashboard", icon: LayoutDashboard },
    { label: "Create", path: "/creation-workspace", icon: Workflow },
    { label: "Studio", path: "/ai-studio", icon: Sparkles, primary: true },
    { label: "Media", path: "/media", icon: Image },
];

export default function AppShell() {
    const { isAuthenticated, loading } = useContext(AuthContext);
    const { dark } = useTheme();
    const [navigationOpen, setNavigationOpen] = useState(false);

    if (loading) return null;
    if (!isAuthenticated) return <Navigate to="/login" replace />;

    return (
        <div className={`${dark ? "dark bg-[#080b18] text-[#f8fafc]" : "bg-[#f4f6fb] text-slate-900"} min-h-screen transition-colors duration-200 lg:flex`}>
            <Sidebar open={navigationOpen} onClose={() => setNavigationOpen(false)} />
            <div className="min-w-0 flex-1 flex flex-col">
                <Topbar onMenu={() => setNavigationOpen(true)} />
                <main className="mx-auto w-full max-w-[1600px] flex-1 overflow-x-hidden p-3 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
                    <Outlet />
                </main>
            </div>

            {/* Mobile App Bottom Navigation */}
            <nav
                aria-label="Mobile navigation"
                className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-[#080b18]/95 lg:hidden"
            >
                <div className="mx-auto flex h-16 max-w-md items-center justify-around">
                    {mobileNav.map(({ label, path, icon: Icon, primary }) => (
                        <NavLink
                            key={path}
                            to={path}
                            className={({ isActive }) =>
                                primary
                                    ? `-mt-5 flex h-12 w-12 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white shadow-lg shadow-[#8057ff]/35 transition active:scale-95`
                                    : `flex min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition ${
                                          isActive
                                              ? "text-[#8057ff] dark:text-[#27d9e8]"
                                              : "text-slate-500 dark:text-[#9aa7bd]"
                                      }`
                            }
                            aria-label={label}
                        >
                            <Icon size={primary ? 22 : 20} />
                            {!primary && <span>{label}</span>}
                        </NavLink>
                    ))}
                    <button
                        type="button"
                        onClick={() => setNavigationOpen(true)}
                        className="flex min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium text-slate-500 transition dark:text-[#9aa7bd]"
                        aria-label="More navigation options"
                    >
                        <Menu size={20} />
                        <span>More</span>
                    </button>
                </div>
            </nav>
        </div>
    );
}
