import { useEffect, useState } from "react";
import { getProjects } from "../../api/project";
import { deleteMedia, deletePublishedVisualFiles as deletePublishedVisualFilesApi, getProjectMedia } from "../../api/media";
import { assetUrl } from "../../api/axios";
import DeleteButton from "../../components/DeleteButton";

const formatSize = (bytes) => {
    if (!Number.isFinite(bytes) || bytes < 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    const units = ["KB", "MB", "GB"];
    let size = bytes / 1024;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) { size /= 1024; unit += 1; }
    return `${size.toFixed(1)} ${units[unit]}`;
};

export default function ImagesPage() {
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState(null);
    const [mediaItems, setMediaItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedIds, setSelectedIds] = useState([]);
    const [deleting, setDeleting] = useState(false);
    const [publishedFileResult, setPublishedFileResult] = useState("");
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [removedFileIds, setRemovedFileIds] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const removeItems = (ids) => {
        setMediaItems((items) => items.filter((item) => !ids.includes(item.id)));
        setSelectedIds((selected) => selected.filter((id) => !ids.includes(id)));
    };

    const deleteSelected = async () => {
        setDeleting(true);
        setError(null);
        try {
            const results = await Promise.allSettled(selectedIds.map((id) => deleteMedia(id)));
            const deletedIds = selectedIds.filter((_, index) =>
                results[index].status === "fulfilled" && results[index].value?.success === true);
            removeItems(deletedIds);
            const failedCount = selectedIds.length - deletedIds.length;
            if (failedCount) {
                setError(`${deletedIds.length} deleted. ${failedCount} could not be deleted. The remaining items are still selected; please try again.`);
            }
            return { success: true };
        } finally {
            setDeleting(false);
        }
    };

    const deletePublishedVisualFiles = async () => {
        if (!window.confirm("Delete image and video files linked to published content in this project? Database records will be kept. Files shared by other library records will be skipped.")) return;
        setDeleting(true);
        setError(null);
        setPublishedFileResult("");
        try {
            const result = await deletePublishedVisualFilesApi(selectedProjectId);
            setRemovedFileIds((ids) => [...new Set([...ids, ...(result.deleted_media_ids || [])])]);
            setPublishedFileResult(`Removed ${result.deleted} file(s). Skipped ${result.skipped}; failed ${result.failed}. Database records were kept.`);
        } catch (err) {
            setError(err.response?.data?.detail || "Unable to remove published visual files.");
        } finally {
            setDeleting(false);
        }
    };

    useEffect(() => {
        const loadProjects = async () => {
            try {
                const { projects: loadedProjects } = await getProjects();
                setProjects(loadedProjects || []);
                if (loadedProjects.length > 0) {
                    setSelectedProjectId(loadedProjects[0].id);
                }
            } catch (err) {
                console.error(err);
                setError("Unable to load projects.");
            }
        };

        loadProjects();
    }, []);

    useEffect(() => {
        let active = true;
        setSelectedIds([]);
        if (!selectedProjectId) {
            setMediaItems([]);
            return;
        }

        const loadMedia = async () => {
            setLoading(true);
            setMediaItems([]);
            setError(null);

            try {
                const response = await getProjectMedia(selectedProjectId);
                if (active) setMediaItems(response.media || []);
            } catch (err) {
                console.error(err);
                if (active) setError("Unable to load media for selected project.");
            } finally {
                if (active) setLoading(false);
            }
        };

        loadMedia();
        return () => { active = false; };
    }, [selectedProjectId]);

    const visibleMedia = mediaItems.filter((item) => {
        const query = search.trim().toLowerCase();
        const matchesSearch = !query || [item.title, item.file_name, item.provider]
            .some((value) => value?.toLowerCase().includes(query));
        return matchesSearch
            && (typeFilter === "all" || item.media_type === typeFilter)
            && (statusFilter === "all" || item.status === statusFilter);
    });
    const mediaTypes = [...new Set(mediaItems.map((item) => item.media_type).filter(Boolean))].sort();
    const statuses = [...new Set(mediaItems.map((item) => item.status).filter(Boolean))].sort();
    const totalPages = Math.max(1, Math.ceil(visibleMedia.length / pageSize));
    const pageMedia = visibleMedia.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const firstVisible = visibleMedia.length ? (currentPage - 1) * pageSize + 1 : 0;
    const lastVisible = Math.min(currentPage * pageSize, visibleMedia.length);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, typeFilter, statusFilter, selectedProjectId]);

    useEffect(() => {
        if (currentPage > totalPages) setCurrentPage(totalPages);
    }, [currentPage, totalPages]);

    return (
        <div className="p-1 sm:p-4 lg:p-8">
            <h1 className="text-3xl font-bold mb-2">Media Library</h1>
            <p className="mb-6 text-slate-500">Manage images, music, audio, and rendered videos for your projects.</p>

            <div className="mb-6 max-w-2xl">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                    Project
                </label>
                <select
                    className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm"
                    value={selectedProjectId || ""}
                    disabled={deleting}
                    onChange={(event) => setSelectedProjectId(Number(event.target.value))}
                >
                    <option value="" disabled>
                        Select a project
                    </option>
                    {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                            {project.title}
                        </option>
                    ))}
                </select>
            </div>

            {error && (
                <div role="alert" className="mb-6 rounded-2xl bg-red-50 border border-red-200 p-4 text-red-700">
                    {error}
                </div>
            )}
            {publishedFileResult && (
                <div role="status" className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 text-slate-700">
                    {publishedFileResult}
                </div>
            )}

            <div className="bg-white rounded-3xl shadow-lg p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold">Media Items</h2>
                    <button type="button" onClick={deletePublishedVisualFiles} disabled={deleting || !selectedProjectId}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                        {deleting ? "Removing files..." : "Delete published visual files"}
                    </button>
                </div>

                {!loading && visibleMedia.length > 0 && (
                    <div className="mb-4 flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm font-medium">
                            <input type="checkbox" className="h-4 w-4 accent-indigo-600"
                                checked={pageMedia.length > 0 && pageMedia.every((item) => selectedIds.includes(item.id))}
                                ref={(input) => { if (input) input.indeterminate = pageMedia.some((item) => selectedIds.includes(item.id)) && !pageMedia.every((item) => selectedIds.includes(item.id)); }}
                                disabled={deleting}
                                onChange={(event) => setSelectedIds((ids) => event.target.checked
                                    ? [...new Set([...ids, ...pageMedia.map((item) => item.id)])]
                                    : ids.filter((id) => !pageMedia.some((item) => item.id === id)))} />
                            Select page
                        </label>
                        <span className="text-sm text-slate-500" aria-live="polite">{selectedIds.length} selected</span>
                        <DeleteButton label={`${selectedIds.length} selected media items`}
                            buttonLabel="Delete selected" disabled={deleting || selectedIds.length === 0}
                            description="This deletes the selected items and their local files, and unlinks them from scenes. Files still used by other library records are kept."
                            onDelete={deleteSelected} onDeleted={() => {}} />
                    </div>
                )}

                {!loading && mediaItems.length > 0 && (
                    <div className="mb-4 grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_180px]">
                        <label className="text-sm font-medium text-slate-700">Search
                            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Title, filename, or provider"
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-normal" />
                        </label>
                        <label className="text-sm font-medium text-slate-700">Media type
                            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-normal">
                                <option value="all">All types</option>{mediaTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </label>
                        <label className="text-sm font-medium text-slate-700">Status
                            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-normal">
                                <option value="all">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                            </select>
                        </label>
                    </div>
                )}
                {loading ? <p className="text-slate-500">Loading media...</p> : mediaItems.length === 0 ? <p className="text-slate-500">No media found for the selected project.</p> : visibleMedia.length === 0 ? <p className="text-slate-500">No media matches these filters.</p> : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr><th className="px-4 py-3">Media</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Size</th><th className="px-4 py-3">Added</th><th className="px-4 py-3">File</th><th className="px-4 py-3">Action</th></tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pageMedia.map((item) => {
                                    const fileRemoved = removedFileIds.includes(item.id);
                                    return <tr key={item.id} className="align-middle hover:bg-slate-50/70">
                                        <td className="px-4 py-3"><label className="flex items-center gap-3 font-medium text-slate-800"><input type="checkbox" className="h-4 w-4 accent-slate-800" checked={selectedIds.includes(item.id)} disabled={deleting} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))} /><span className="min-w-0"><span className="block max-w-xs truncate">{item.title || item.file_name || `Media ${item.id}`}</span><span className="block max-w-xs truncate text-xs font-normal text-slate-500">{item.file_name}</span></span></label></td>
                                        <td className="px-4 py-3 capitalize text-slate-600">{item.media_type || "—"}</td>
                                        <td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">{fileRemoved ? "file removed" : item.status || "unknown"}</span></td>
                                        <td className="px-4 py-3 text-slate-600">{formatSize(item.file_size)}</td>
                                        <td className="px-4 py-3 text-slate-600">{item.created_at ? new Date(item.created_at).toLocaleDateString() : "—"}</td>
                                        <td className="px-4 py-3">{fileRemoved ? <span className="text-slate-400">Unavailable</span> : item.file_url ? <a href={assetUrl(item.file_url)} target="_blank" rel="noreferrer" className="font-medium text-slate-700 underline underline-offset-2 hover:text-black">Open</a> : <span className="text-slate-400">Unavailable</span>}</td>
                                        <td className="px-4 py-3"><DeleteButton disabled={deleting} label={item.title || item.file_name || `media ${item.id}`} description="This deletes the item and its local file, and unlinks it from scenes. Files still used by other library records are kept." onDelete={async () => { setDeleting(true); try { return await deleteMedia(item.id); } finally { setDeleting(false); } }} onDeleted={() => removeItems([item.id])} /></td>
                                    </tr>;
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                {!loading && visibleMedia.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                            <span>Showing {firstVisible}–{lastVisible} of {visibleMedia.length}</span>
                            <label className="flex items-center gap-2">Rows per page
                                <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setCurrentPage(1); }} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5">
                                    <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
                                </select>
                            </label>
                        </div>
                        <nav aria-label="Media table pagination" className="flex items-center gap-2">
                            <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage <= 1}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                            <span aria-live="polite" className="min-w-20 text-center text-sm text-slate-600">Page {currentPage} of {totalPages}</span>
                            <button type="button" onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} disabled={currentPage >= totalPages}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
                        </nav>
                    </div>
                )}
            </div>
        </div>
    );
}
