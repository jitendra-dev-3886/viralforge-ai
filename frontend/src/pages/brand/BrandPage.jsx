import { Link } from "react-router-dom";
import { BadgeCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { useBrand } from "../../context/BrandContext";
import { assetUrl } from "../../api/axios";

export default function BrandPage() {
    const { brands, loading, removeBrand } = useBrand();

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this brand?")) {
            await removeBrand(id);
        }
    };

    return (
        <div className="mx-auto max-w-7xl pb-10">
            {/* Header */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Brand Studio</h1>
                    <p className="mt-1 text-sm text-[#9aa7bd]">Manage your brand identities, voices, and styles for AI generation.</p>
                </div>
                <Link
                    to="/brands/create"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8057ff] to-[#27d9e8] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#8057ff]/25 transition hover:opacity-95"
                >
                    <Plus size={17} /> New Brand
                </Link>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="h-52 animate-pulse rounded-2xl border border-white/[0.08] bg-[#10162a]" />
                    ))}
                </div>
            )}

            {/* Empty State */}
            {!loading && brands.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#10162a] p-16 text-center">
                    <BadgeCheck size={36} className="mx-auto text-[#475569]" />
                    <h2 className="mt-4 text-xl font-semibold text-white">No Brands Yet</h2>
                    <p className="mt-2 text-sm text-[#9aa7bd]">Create your first brand to keep every AI campaign consistent.</p>
                    <Link
                        to="/brands/create"
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#8057ff] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6d42f5]"
                    >
                        <Plus size={16} /> Create Brand
                    </Link>
                </div>
            )}

            {/* Brand Cards Grid */}
            {!loading && brands.length > 0 && (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {brands.map((brand) => (
                        <div
                            key={brand.id}
                            className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#10162a] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[#8057ff]/45 hover:bg-[#151d32] hover:shadow-lg hover:shadow-[#8057ff]/10"
                        >
                            <div>
                                <div className="flex items-center gap-4">
                                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#151d32]">
                                        <img
                                            src={assetUrl(brand.logo)}
                                            alt={`${brand.name} logo`}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="truncate text-lg font-semibold text-white">{brand.name}</h2>
                                        <span className="mt-1 inline-block rounded-full border border-[#27d9e8]/25 bg-[#27d9e8]/10 px-2.5 py-0.5 text-xs font-medium text-[#27d9e8]">
                                            {brand.niche || "No niche set"}
                                        </span>
                                    </div>
                                </div>
                                <p className="mt-5 line-clamp-3 text-sm leading-6 text-[#9aa7bd]">
                                    {brand.description || "No description provided."}
                                </p>
                            </div>

                            <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
                                <Link
                                    to={`/brands/${brand.id}/edit`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#8057ff]/50 hover:bg-[#8057ff]/15"
                                >
                                    <Pencil size={13} /> Edit
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(brand.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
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
