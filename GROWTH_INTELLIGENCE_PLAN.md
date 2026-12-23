# Growth Intelligence implementation plan

## Existing architecture

- FastAPI and SQLAlchemy provide the API, persistence, authentication, and service layer.
- React provides the application UI. The existing `TrendingTopics` component is used during content creation.
- Content generation uses `AIService`, `PromptEngine`, and the configured multi-provider AI client.
- Live topic candidates currently come from YouTube, NewsAPI, and Google News RSS, then pass through `TrendAIRanker`.
- Provider requests now run concurrently with bounded network timeouts. YouTube OR searches use the API's documented pipe syntax. If AI curation is unavailable or times out, the UI receives the filtered live source titles instead of waiting through model/provider retries.
- Brands, projects, content, scenes, trends, schedules, and publishing jobs already have models. Analytics currently counts saved work and media; it does not ingest social performance metrics.

## Reusable components

`TrendService`, `TrendAIRanker`, `AIService`, `PromptEngine`, the trend provider modules, project/brand context, publishing jobs, and the existing analytics and topic-picker UI.

## Missing capabilities

- Durable trend observations with individual provider references and freshness history.
- Google Trends, Reddit, and search-demand integrations; competition estimates must not be fabricated when no source exists.
- Dedicated hook, shareability, search-intent, and originality workflows with editable regeneration.
- Platform analytics ingestion and performance learning. This depends on connected account scopes and provider APIs.
- A growth dashboard for research, opportunity review, and performance patterns.

## Database plan

Reuse existing `Trend` and `Content` data where possible. Add an additive migration only when the observation or assessment fields cannot be represented safely in those models. Keep raw provider evidence and timestamps separate from AI-generated recommendations. Do not persist invented demand, competition, or performance scores.

## API plan

Extend trend responses with source-backed opportunity metadata first. Add authenticated research and hook/shareability endpoints in a later phase, then add observation history and performance ingestion only for providers that expose the required data.

## Frontend plan

Enrich the existing trend picker with evidence time, suggested hook, angle, search terms, share/save rationale, and format. Follow with a Growth Intelligence dashboard that reuses brand/project context and links into the existing editor and publishing flow.

## Phases

1. **Topic opportunity foundation (implemented):** add source-backed hook, angle, search terms, share/save rationale, recommended format, and fetch time to live topic cards.
2. **Research and quality tools (partially implemented):** add reusable, schema-validated topic research, hook variations, search intelligence, shareability, and originality endpoints with focused UI. The first endpoint and in-picker research panel are implemented; history comparison is limited to the latest ten project items and is not semantic.
3. **Durable intelligence:** store timestamped provider observations and deduplicate topics; report trend status only when repeated observations support it. A first `growth_research` table now persists the on-demand briefs and any supplied source title/check time. Provider URLs, trend snapshots, and trend lifecycle history remain outstanding.
4. **Performance learning:** ingest available platform metrics, expose source and coverage limits, and derive recommendations from observed account data.

## Current limitations

The current trend providers return titles rather than source URLs or trend-volume series. The displayed time is when ViralFlow checked the source, not the publication time or evidence of growth. Search terms and hooks are AI suggestions, not measured search-volume data. No trend score or viral-success prediction is provided.
