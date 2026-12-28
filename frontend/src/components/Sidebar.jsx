import {
    LayoutDashboard,
    Sparkles,
    Workflow,
    FolderKanban,
    BadgeCheck,
    Image,
    Mic,
    Video,
    FileText,
    DownloadCloud,
    Layers,
    Type,
    CalendarDays,
    History,
    BarChart3,
    FileOutput,
    Settings,
    ShieldCheck,
    PanelLeftClose,
    PanelLeftOpen,
    X,
} from "lucide-react";

import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const menus = [
    {
        name: "Dashboard",
        icon: LayoutDashboard,
        path: "/dashboard",
    },

    {
        name: "Brands",
        icon: BadgeCheck,
        path: "/brands",
    },

    {
        name: "Projects",
        icon: FolderKanban,
        path: "/projects",
    },

    { name: "Creation Workspace", icon: Workflow, path: "/creation-workspace" },

    {
        name: "AI Studio",
        icon: Sparkles,
        path: "/ai-studio",
    },

    { name: "Auto Mode", icon: CalendarDays, path: "/auto-mode" },

    // {
    //     name: "Content",
    //     icon: FileText,
    //     path: "/generate",
    // },

    {
        name: "Media",
        icon: Image,
        path: "/media",
    },

    {
        name: "Render",
        icon: Video,
        path: "/render",
    },

    {
        name: "Voice",
        icon: Mic,
        path: "/voice",
    },

    // {
    //     name: "Downloader",
    //     icon: DownloadCloud,
    //     path: "/downloader",
    // },

    // {
    //     name: "Scenes",
    //     icon: Layers,
    //     path: "/scenes",
    // },

    // {
    //     name: "Subtitle",
    //     icon: Type,
    //     path: "/subtitle",
    // },

    {
        name: "Scheduler",
        icon: CalendarDays,
        path: "/scheduler",
    },

    {
        name: "History",
        icon: History,
        path: "/history",
    },

    {
        name: "Analytics",
        icon: BarChart3,
        path: "/analytics",
    },

    {
        name: "Export",
        icon: FileOutput,
        path: "/export",
    },

    {
        name: "Settings",
        icon: Settings,
        path: "/settings",
    },

    { name: "Plans & usage", icon: BadgeCheck, path: "/billing" },

    { name: "Super Admin", icon: ShieldCheck, path: "/admin", adminOnly: true },

];

export default function Sidebar({ open = false, onClose = () => {} }) {

    const [collapsed, setCollapsed] = useState(false);
    const { user } = useContext(AuthContext);

    return (
        <>
        {open && <button type="button" aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden" />}
        <aside
            className={`fixed inset-y-0 left-0 z-40 flex min-h-screen w-[min(18rem,85vw)] flex-col border-r border-white/10 bg-[#080b18] text-[#f8fafc] shadow-2xl transition-all duration-300 lg:sticky lg:top-0 lg:z-auto lg:translate-x-0 lg:shadow-none ${
                open ? "translate-x-0" : "-translate-x-full"
            } ${collapsed ? "lg:w-20" : "lg:w-72"}`}
        >

            <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">

                {!collapsed && (

                    <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8057ff] to-[#27d9e8] text-white shadow-lg shadow-[#8057ff]/25">
                            <Sparkles size={18} />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold tracking-tight text-white">
                                ViralFlow
                            </h2>
                            <p className="text-[11px] font-medium text-[#9aa7bd]">
                                AI Creative Studio
                            </p>
                        </div>
                    </div>

                )}

                <button className="hidden rounded-lg p-1.5 text-[#9aa7bd] transition hover:bg-white/10 hover:text-white lg:block"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >

                    {collapsed ? (
                        <PanelLeftOpen size={19}/>
                    ) : (
                        <PanelLeftClose size={19}/>
                    )}

                </button>
                <button type="button" className="rounded-lg p-2 text-[#9aa7bd] hover:bg-white/10 hover:text-white lg:hidden" onClick={onClose} aria-label="Close navigation"><X size={20} /></button>

            </div>

            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-6">

                {menus
                    .filter((menu) => !menu.hidden && (!menu.adminOnly || user?.is_super_admin))
                    .map((menu) => {

                        const Icon = menu.icon;

                        return (

                        <NavLink

                            key={menu.name}

                            to={menu.path}
                            onClick={onClose}

                            className={({ isActive }) =>

                                `flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150

                                ${
                                    isActive
                                        ? "bg-gradient-to-r from-[#8057ff] to-[#6d42f5] text-white shadow-md shadow-[#8057ff]/25"
                                        : "text-[#9aa7bd] hover:bg-white/[0.06] hover:text-white"
                                }`

                            }

                        >

                            <Icon size={19}/>

                            {(!collapsed || open) && (

                                <span>

                                    {menu.name}

                                </span>

                            )}

                        </NavLink>

                    );

                })}

            </nav>

        </aside>
        </>

    );

}
