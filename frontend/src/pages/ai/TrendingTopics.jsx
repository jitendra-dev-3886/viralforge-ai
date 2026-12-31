import { useEffect, useState } from "react";
import { Flame, Pencil } from "lucide-react";
import { getTrending } from "../../api/trends";
import { researchTopic } from "../../api/intelligence";

export default function TrendingTopics({ niche, projectId, platform, contentType, onSelect, value, title = "5. Choose a topic" }) {
    const [activeTab, setActiveTab] = useState("trending");
    const [trendingTopics, setTrendingTopics] = useState([]);
    const [topicMeta, setTopicMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [myTopic, setMyTopic] = useState("");
    const [researching, setResearching] = useState("");
    const [research, setResearch] = useState(null);
    const [researchError, setResearchError] = useState("");

    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();

        const fetchTrending = async () => {
            if (!niche) {
                setTrendingTopics([]);
                setTopicMeta(null);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const data = await getTrending(niche, 10, { project_id: projectId || undefined, platform, content_type: contentType }, controller.signal);
                const topics = Array.isArray(data) ? data : data?.trends || [];
                const relevantTopics = topics
                    .map((item) => (
                        typeof item === "string"
                            ? { title: item, source: "live" }
                            : item
                    ))
                    .filter((item) => item?.title);

                if (!cancelled) {
                    setTrendingTopics(relevantTopics);
                    setTopicMeta(data && !Array.isArray(data) ? data : null);
                }
            } catch (err) {
                if (cancelled || controller.signal.aborted) return;
                console.error("Trending fetch failed", err);
                if (!cancelled) {
                    const detail = err.response?.data?.detail;
                    setError(typeof detail === "string" ? detail : detail?.message || "Unable to load creator topics right now.");
                    setTrendingTopics([]);
                    setTopicMeta(null);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        // Let dependent project/niche updates settle before consuming provider quota.
        const timer = setTimeout(fetchTrending, 300);

        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller.abort();
        };
    }, [niche, projectId, platform, contentType]);

    const displayNiche = topicMeta?.niche || (niche || "").replaceAll("_", " ");

    const createResearch = async (topic) => {
        setResearching(topic.title);
        setResearchError("");
        setResearch(null);
        try {
            const result = await researchTopic({
                topic: topic.title, niche, project_id: projectId || undefined,
                platform: platform || "Instagram", content_type: contentType || "Reel",
                language: topic.language === "hi" ? "Hindi" : "English",
                source_title: topic.source_title || undefined,
                source_observed_at: topic.observed_at || undefined,
            });
            setResearch(result);
        } catch (err) {
            const detail = err.response?.data?.detail;
            setResearchError(typeof detail === "string" ? detail : detail?.message || "Unable to research this topic.");
        } finally {
            setResearching("");
        }
    };

    const topicCard = (topic, index, icon) => (
        <article key={`${topic.title}-${index}`} className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
            <button type="button" onClick={() => onSelect(topic.title)}
                aria-pressed={value === undefined ? undefined : value === topic.title}
                className="w-full text-left transition hover:text-blue-700">
            <div className="flex items-start justify-between gap-3">
                <span><span className="mb-1 block text-xs text-slate-500">{topic.language === "hi" ? "हिंदी" : "English"}</span>{icon} {topic.title}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        topic.source === "google_sheets_fallback"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                    }`}>
                        {topic.source === "google_sheets_fallback"
                            ? "Google Sheet"
                            : topic.ai_curated === false
                            ? "Live source"
                            : "Trending"}
                    </span>
            </div>
            </button>
            {topic.source_title && <p className="mt-2 text-xs text-slate-500">Based on: {topic.source_title}</p>}
            {topic.hook && <p className="mt-2 text-xs text-slate-700"><strong>Hook:</strong> {topic.hook}</p>}
            {topic.angle && <p className="mt-1 text-xs text-slate-600"><strong>Angle:</strong> {topic.angle}</p>}
            {topic.shareability && <p className="mt-1 text-xs text-slate-600"><strong>Save/share value:</strong> {topic.shareability}</p>}
            {!!topic.search_keywords?.length && <p className="mt-1 text-xs text-slate-600"><strong>Search terms:</strong> {topic.search_keywords.join(", ")}</p>}
            {topic.recommended_format && <p className="mt-1 text-xs text-slate-500"><strong>Suggested format:</strong> {topic.recommended_format}</p>}
            {topic.observed_at && <p className="mt-1 text-[10px] text-slate-400">Source checked {new Date(topic.observed_at).toLocaleString()}</p>}
            <button type="button" disabled={!!researching} onClick={() => createResearch(topic)}
                className="mt-3 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50">
                {researching === topic.title ? "Researching…" : "Research opportunity"}
            </button>
        </article>
    );

    return (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-lg font-semibold text-slate-900">
                {title}
            </h2>
            <p className="mb-4 text-sm text-slate-500">
                Up to 5 Hindi and 5 English creator-ready topics, based on recent trends and filtered for your niche and audience.
            </p>

            <div className="mb-4 flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => setActiveTab("trending")}
                    className={`rounded-lg px-5 py-2 ${
                        activeTab === "trending"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                >
                    <Flame size={18} className="mr-2 inline" />
                    Creator trends
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("custom")}
                    className={`rounded-lg px-5 py-2 ${
                        activeTab === "custom"
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                >
                    <Pencil size={18} className="mr-2 inline" />
                    My Topic
                </button>
            </div>

            {activeTab === "trending" && (
                <div>
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3, 4].map((item) => (
                                <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                            ))}
                        </div>
                    ) : (
                        <>
                            {error && (
                                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
                                <span>
                                    Showing {trendingTopics.length} topics for {displayNiche}.
                                </span>

                            </div>

                            {trendingTopics.length > 0 && trendingTopics.length < 10 && (
                                <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                    Fewer than 5 live topics are currently available in one or both languages. Only available results are shown.
                                </p>
                            )}

                            <div className="grid max-h-[460px] gap-2 overflow-y-auto pr-1 md:grid-cols-2">
                                {trendingTopics.map((topic, index) => topicCard(topic, index, "🔥"))}
                            </div>

                            {researchError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{researchError}</p>}
                            {research?.research && <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-slate-700">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <h3 className="font-semibold text-slate-900">Topic research: {research.topic}</h3>
                                    <button type="button" onClick={() => setResearch(null)} className="text-xs text-slate-500 hover:text-slate-900">Close</button>
                                </div>
                                <p><strong>Audience:</strong> {research.research.audience}</p>
                                <p className="mt-1"><strong>Audience need:</strong> {research.research.audience_problem}</p>
                                <p className="mt-1"><strong>Why it matters:</strong> {research.research.why_it_matters}</p>
                                <h4 className="mt-3 font-semibold">Distinct angles</h4>
                                <ul className="list-disc pl-5">{research.research.angles.map((item) => <li key={item}>{item}</li>)}</ul>
                                <h4 className="mt-3 font-semibold">Hook and visual openings</h4>
                                <div className="mt-1 grid gap-2 sm:grid-cols-2">{research.research.hooks.map((item) => <div key={item.approach} className="rounded-lg bg-white p-3"><p className="text-xs font-semibold uppercase text-indigo-700">{item.approach}</p><p className="mt-1">{item.hook}</p><p className="mt-1 text-xs text-slate-500">Visual: {item.visual_opening}</p></div>)}</div>
                                <p className="mt-3"><strong>Share/save:</strong> {research.research.shareability.motivation} {research.research.shareability.improvement}</p>
                                <p className="mt-2"><strong>Search intent:</strong> {research.research.search.intent}</p>
                                <p className="mt-1"><strong>Keywords:</strong> {[...research.research.search.primary_keywords, ...research.research.search.long_tail_keywords].join(", ")}</p>
                                <p className="mt-1"><strong>Related keywords:</strong> {[...research.research.search.secondary_keywords, ...research.research.search.semantic_variations].join(", ")}</p>
                                <p className="mt-1"><strong>Questions:</strong> {research.research.search.related_questions.join(" · ")}</p>
                                {!!research.research.search.relevant_hashtags.length && <p className="mt-1"><strong>Hashtags:</strong> {research.research.search.relevant_hashtags.join(" ")}</p>}
                                <p className="mt-3"><strong>Originality check:</strong> {research.research.originality.differentiation}</p>
                                {!!research.research.originality.repeated_elements.length && <p className="mt-1"><strong>Potential repeats:</strong> {research.research.originality.repeated_elements.join(" · ")}</p>}
                                <h4 className="mt-3 font-semibold">{platform || "Platform"} optimization</h4>
                                {research.research.platform_optimization.title && <p className="mt-1"><strong>Title:</strong> {research.research.platform_optimization.title}</p>}
                                {research.research.platform_optimization.description && <p className="mt-1"><strong>Description:</strong> {research.research.platform_optimization.description}</p>}
                                {research.research.platform_optimization.caption && <p className="mt-1"><strong>Caption:</strong> {research.research.platform_optimization.caption}</p>}
                                {research.research.platform_optimization.cover_text && <p className="mt-1"><strong>Cover text:</strong> {research.research.platform_optimization.cover_text}</p>}
                                {research.research.platform_optimization.opening_retention && <p className="mt-1"><strong>Opening retention:</strong> {research.research.platform_optimization.opening_retention}</p>}
                                {!!research.research.platform_optimization.tags.length && <p className="mt-1"><strong>Tags:</strong> {research.research.platform_optimization.tags.join(", ")}</p>}
                                <p className="mt-2 text-xs text-slate-500">Suggested keywords are not measured search-volume data. This brief does not predict viral performance.</p>
                            </div>}

                            {!trendingTopics.length && !error && (
                                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                                    {niche ? "No live topics are available right now. Try again later or enter your own topic." : "Select a niche to load live topics."}
                                </p>
                            )}
                        </>
                    )}
                </div>
            )}

            {activeTab === "custom" && (
                <textarea
                    rows={5}
                    placeholder="Write your own topic..."
                    value={value ?? myTopic}
                    onChange={(event) => {
                        setMyTopic(event.target.value);
                        onSelect(event.target.value);
                    }}
                    className="w-full rounded-xl border p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            )}
        </section>
    );
}
