import { Link } from "react-router-dom";
import { Eye, FolderKanban, Pencil, Plus, Trash2 } from "lucide-react";
import { useProject } from "../../context/ProjectContext";

export default function ProjectList() {
    const { projects, loading, removeProject } = useProject();

    const handleDelete = async (projectId) => {
        if (window.confirm("Delete this project? This cannot be undone.")) {
            await removeProject(projectId);
        }
    };

    return (
        <div className="mx-auto max-w-7xl pb-10">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Projects</h1>
                    <p className="mt-1 text-sm text-[#9aa7bd]">Browse and manage your AI content projects.</p>
                </div>
                <Link
                    to="/projects/create"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8057ff] to-[#27d9e8] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95"
                >
                    <Plus size={17} /> New Project
                </Link>
            </div>

            {loading ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((item) => (
                        <div key={item} className="h-52 animate-pulse rounded-2xl border border-white/[0.08] bg-[#10162a]" />
                    ))}
                </div>
            ) : projects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#10162a] p-16 text-center">
                    <FolderKanban size={36} className="mx-auto text-[#475569]" />
                    <h2 className="mt-4 text-xl font-semibold text-white">No projects yet</h2>
                    <p className="mt-2 text-sm text-[#9aa7bd]">Create a project to start generating content from your brands and prompts.</p>
                    <Link
                        to="/projects/create"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#8057ff] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6d42f5]"
                    >
                        <Plus size={16} /> Create Project
                    </Link>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {projects.map((project) => (
                        <div
                            key={project.id}
                            className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#10162a] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[#8057ff]/45 hover:bg-[#151d32] hover:shadow-lg hover:shadow-[#8057ff]/10"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="line-clamp-2 text-lg font-semibold text-white">{project.title}</h2>
                                    <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#27d9e8]">
                                        {project.status || "draft"}
                                    </span>
                                </div>
                                <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#9aa7bd]">
                                    {project.topic || "No topic specified."}
                                </p>

                                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[#cbd5e1]">
                                        {project.platform || "Multi-platform"}
                                    </span>
                                    <span className="rounded-lg border border-[#8057ff]/25 bg-[#8057ff]/10 px-2.5 py-1 text-[#c4b5fd]">
                                        {project.content_type || "Content"}
                                    </span>
                                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[#9aa7bd]">
                                        {project.language || "English"}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                                <Link
                                    to={`/projects/${project.id}`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/25 hover:bg-white/10"
                                >
                                    <Eye size={13} /> View
                                </Link>
                                <Link
                                    to={`/projects/${project.id}/edit`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#8057ff]/35 bg-[#8057ff]/15 px-3 py-1.5 text-xs font-semibold text-[#c4b5fd] transition hover:bg-[#8057ff]/25"
                                >
                                    <Pencil size={13} /> Edit
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(project.id)}
                                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                                >
                                    <Trash2 size={13} /> Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
