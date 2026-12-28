import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    BadgeCheck,
    Clapperboard,
    FileText,
    FolderKanban,
    Image,
    Mic,
    Plus,
    Sparkles,
} from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { useBrand } from "../../context/BrandContext";
import { useProject } from "../../context/ProjectContext";
import { getAllContents } from "../../api/content";

const quickActions = [
    {
        title: "New project",
        description: "Set up a workspace for your next campaign.",
        path: "/projects/create",
        icon: FolderKanban,
        tone: "bg-[#8057ff]/15 text-[#a78bfa] border-[#8057ff]/25",
    },
    {
        title: "Create a brand",
        description: "Add voice, style, and brand details once.",
        path: "/brands/create",
        icon: BadgeCheck,
        tone: "bg-[#27d9e8]/15 text-[#27d9e8] border-[#27d9e8]/25",
    },
    {
        title: "Generate content",
        description: "Create scripts, captions, and visual scenes.",
        path: "/generate",
        icon: Sparkles,
        tone: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/25",
    },
    {
        title: "Create voiceover",
        description: "Turn scene copy into natural-sounding speech.",
        path: "/voice",
        icon: Mic,
        tone: "bg-rose-500/15 text-rose-300 border-rose-500/25",
    },
    {
        title: "Render video",
        description: "Combine scenes into a final export.",
        path: "/render",
        icon: Clapperboard,
        tone: "bg-emerald-500/15 text-emerald-300 border-emerald-500/25",
    },
    {
        title: "Manage media",
        description: "Review images and assets for your projects.",
        path: "/media",
        icon: Image,
        tone: "bg-sky-500/15 text-sky-300 border-sky-500/25",
    },
];

export default function Dashboard() {
    const { user } = useContext(AuthContext);
    const { projects, loading: projectsLoading } = useProject();
    const { brands, loading: brandsLoading } = useBrand();
    const [compliance, setCompliance] = useState([]);
    useEffect(() => {
        let active = true;
        getAllContents({ limit: 5, summary: true }).then((result) => {
            if (active) setCompliance((result.contents || []).slice(0, 5));
        }).catch(() => {});
        return () => { active = false; };
    }, []);
    const activeProjects = projects.filter((project) => project.status !== "archived");
    const recentProjects = projects.slice(0, 4);

    return (
        <div className="mx-auto max-w-7xl pb-10">
            <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#080b18] via-[#10162a] to-[#1a1438] px-6 py-8 text-white shadow-xl sm:px-8">
                <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#8057ff]/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#27d9e8]/15 blur-3xl" />
                <div className="relative">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#27d9e8]">
                    <Sparkles size={13} /> ViralFlow Studio
                </p>
                <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome back, {user?.name?.split(" ")[0] || "creator"}.</h2>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#9aa7bd] sm:text-base">Pick up a project or start a new piece of content from one focused AI creative workspace.</p>
                    </div>
                    <Link to="/generate" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8057ff] to-[#27d9e8] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95">
                        <Sparkles size={17} /> Generate content
                    </Link>
                </div>
                </div>
            </section>

            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Metric label="Active projects" value={projectsLoading ? "—" : activeProjects.length} icon={FolderKanban} tone="text-[#a78bfa] bg-[#8057ff]/15 border-[#8057ff]/25" />
                <Metric label="Brand profiles" value={brandsLoading ? "—" : brands.length} icon={BadgeCheck} tone="text-[#27d9e8] bg-[#27d9e8]/15 border-[#27d9e8]/25" />
                <Metric label="Ready to generate" value={projectsLoading ? "—" : activeProjects.length} icon={Sparkles} tone="text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/25" />
                <Metric label="Recent projects" value={projectsLoading ? "—" : recentProjects.length} icon={FileText} tone="text-emerald-300 bg-emerald-500/15 border-emerald-500/25" />
            </section>

            <section className="mt-8">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-semibold text-white">Quick actions</h3>
                        <p className="mt-1 text-sm text-[#9aa7bd]">Start the next step without digging through the navigation.</p>
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <Link key={action.title} to={action.path} className="group rounded-2xl border border-white/[0.08] bg-[#10162a] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#8057ff]/45 hover:bg-[#151d32] hover:shadow-lg hover:shadow-[#8057ff]/10">
                                <div className="flex items-start justify-between gap-4">
                                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${action.tone}`}><Icon size={20} /></span>
                                    <ArrowRight size={18} className="mt-1 text-[#64748b] transition group-hover:translate-x-0.5 group-hover:text-[#27d9e8]" />
                                </div>
                                <h4 className="mt-4 font-semibold text-white">{action.title}</h4>
                                <p className="mt-1 text-sm leading-5 text-[#9aa7bd]">{action.description}</p>
                            </Link>
                        );
                    })}
                </div>
            </section>

            <section className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10162a]">
                <div className="border-b border-white/[0.08] px-5 py-4">
                    <h3 className="font-semibold text-white">Originality and compliance</h3>
                    <p className="mt-1 text-sm text-[#9aa7bd]">Internal quality signals for your recent content, not a platform monetization decision.</p>
                </div>
                {compliance.length ? <div className="divide-y divide-white/[0.06]">{compliance.map((item) => {
                    const report = item.generation_config?.compliance_report;
                    const status = report?.status || "NOT CHECKED";
                    return <div key={item.id} className="px-5 py-4 transition hover:bg-[#151d32]/60">
                        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium text-white">{item.title}</span><span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs font-semibold text-[#27d9e8]">{status}</span></div>
                        <p className="mt-2 text-sm text-[#9aa7bd]">Script similarity: {report ? `${Math.round((report.script_similarity || 0) * 100)}%` : "not checked"} · Repeated hooks: {report?.repeated_hooks?.length || 0} · Visual reuse: {report?.visual_reuse?.length || 0} · Missing license: {report?.missing_license?.length || 0} · Reports: {item.generation_config?.compliance_history?.length || 0}</p>
                        {report?.recommendations?.length > 0 && <p className="mt-1 text-sm text-amber-300">{report.recommendations[0]}</p>}
                        {report?.reasons?.length > 0 && <p className="mt-1 text-xs text-[#64748b]">Latest report: {report.reasons.join(" · ")}</p>}
                    </div>;
                })}</div> : <p className="px-5 py-6 text-sm text-[#9aa7bd]">No content has been checked yet. Compliance reports are created when you review content or schedule it.</p>}
            </section>

            <section className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10162a]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                    <div>
                        <h3 className="font-semibold text-white">Recent projects</h3>
                        <p className="mt-1 text-sm text-[#9aa7bd]">Continue from where you left off.</p>
                    </div>
                    <Link to="/projects" className="text-sm font-semibold text-[#a78bfa] hover:text-[#27d9e8]">View all</Link>
                </div>
                {projectsLoading ? (
                    <div className="space-y-3 p-5">{[1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-white/[0.06]" />)}</div>
                ) : recentProjects.length ? (
                    <div className="divide-y divide-white/[0.06]">
                        {recentProjects.map((project) => (
                            <Link key={project.id} to={`/projects/${project.id}`} className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-[#151d32]">
                                <div className="min-w-0">
                                    <p className="truncate font-medium text-white">{project.title}</p>
                                    <p className="mt-1 truncate text-sm text-[#9aa7bd]">{project.topic}</p>
                                </div>
                                <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs font-medium capitalize text-[#cbd5e1]">{project.status || "draft"}</span>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="px-5 py-10 text-center">
                        <FolderKanban size={28} className="mx-auto text-[#475569]" />
                        <p className="mt-3 font-medium text-white">No projects yet</p>
                        <Link to="/projects/create" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#27d9e8]"><Plus size={16} /> Create your first project</Link>
                    </div>
                )}
            </section>
        </div>
    );
}

function Metric({ label, value, icon: Icon, tone }) {
    return (
        <div className="rounded-2xl border border-white/[0.08] bg-[#10162a] p-5 transition duration-200 hover:border-[#8057ff]/35 hover:bg-[#151d32]">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[#9aa7bd]">{label}</p>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${tone}`}><Icon size={18} /></span>
            </div>
            <p className="mt-4 text-3xl font-bold tracking-tight text-white">{value}</p>
        </div>
    );
}
