import json

from pydantic import BaseModel, Field, ValidationError

from app.core.user_ai_client import generate_user_content
from app.models.content import Content
from app.models.growth_research import GrowthResearch
from app.models.project import Project
from app.services.ai_service import AIService


class HookIdea(BaseModel):
    approach: str = Field(min_length=2, max_length=80)
    hook: str = Field(min_length=4, max_length=300)
    visual_opening: str = Field(min_length=4, max_length=300)


class SearchResearch(BaseModel):
    primary_keywords: list[str] = Field(default_factory=list, max_length=3)
    secondary_keywords: list[str] = Field(default_factory=list, max_length=4)
    long_tail_keywords: list[str] = Field(default_factory=list, max_length=4)
    related_questions: list[str] = Field(default_factory=list, max_length=4)
    semantic_variations: list[str] = Field(default_factory=list, max_length=4)
    relevant_hashtags: list[str] = Field(default_factory=list, max_length=5)
    intent: str = Field(default="", max_length=160)


class ShareabilityResearch(BaseModel):
    strengths: list[str] = Field(default_factory=list, max_length=4)
    motivation: str = Field(default="", max_length=240)
    improvement: str = Field(default="", max_length=300)


class OriginalityResearch(BaseModel):
    repeated_elements: list[str] = Field(default_factory=list, max_length=5)
    differentiation: str = Field(default="", max_length=300)


class PlatformOptimization(BaseModel):
    title: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=600)
    caption: str = Field(default="", max_length=800)
    tags: list[str] = Field(default_factory=list, max_length=12)
    cover_text: str = Field(default="", max_length=100)
    opening_retention: str = Field(default="", max_length=300)


class TopicResearch(BaseModel):
    audience: str = Field(min_length=3, max_length=300)
    audience_problem: str = Field(min_length=3, max_length=300)
    why_it_matters: str = Field(min_length=3, max_length=300)
    angles: list[str] = Field(min_length=3, max_length=3)
    hooks: list[HookIdea] = Field(min_length=3, max_length=3)
    shareability: ShareabilityResearch
    search: SearchResearch
    originality: OriginalityResearch
    platform_optimization: PlatformOptimization = Field(default_factory=PlatformOptimization)
    suggested_format: str = Field(min_length=2, max_length=100)


class IntelligenceService:
    @staticmethod
    def research(db, user_id, request, credentials):
        project_context = ""
        recent_content = []
        if request.project_id:
            project = db.query(Project).filter(
                Project.id == request.project_id, Project.user_id == user_id,
            ).first()
            if not project:
                from fastapi import HTTPException
                raise HTTPException(404, "Project not found.")
            project_context = f"Project: {project.title}\nProject topic: {project.topic}\nBrand: {getattr(project.brand, 'name', '')}"
            recent_content = db.query(Content).filter(
                Content.project_id == project.id, Content.user_id == user_id,
            ).order_by(Content.created_at.desc()).limit(10).all()

        history = [{"title": item.title, "hook": (item.hook or "")[:180], "script": (item.script or "")[:260]}
                   for item in recent_content]
        evidence = f"Supplied live source title: {request.source_title}" if request.source_title else "No live source evidence supplied. Do not call this topic trending."
        prompt = f"""Act as a research-driven social growth strategist. Return a useful, non-generic topic brief.
Topic: {request.topic}
Niche: {request.niche}
Audience: {request.audience or 'Infer a specific audience from the niche and topic'}
Platform: {request.platform}
Format: {request.content_type}
Language: {request.language}
{project_context}
Evidence: {evidence}
Recent project content to avoid repeating: {json.dumps(history, ensure_ascii=False)}

Return one compact JSON object with exactly these keys: audience, audience_problem, why_it_matters,
angles, hooks, shareability, search, originality, platform_optimization, suggested_format.
Use these value shapes: angles is a string array; hooks is an array of objects with approach, hook,
visual_opening; shareability has strengths, motivation, improvement; search has primary_keywords,
secondary_keywords, long_tail_keywords, related_questions, semantic_variations, relevant_hashtags, intent;
originality has repeated_elements and differentiation; platform_optimization has title, description,
caption, tags, cover_text, opening_retention. Use arrays even when a list has one item.
Provide exactly 3 genuinely different angles and exactly 3 concise hooks from different approaches
(curiosity, problem-solution, relatable, emotional, contrarian, myth/reality, useful challenge). Keep
each hook and angle under 20 words. Each hook needs a short visual_opening suitable for the selected
platform and format. Avoid generic openings and deceptive
promises. Search terms are suggested wording, not measured search volume. Do not invent trend growth,
competition, audience statistics, facts, sources, or performance. If evidence is absent, treat this as
an evergreen content opportunity. Relevant hashtags only. Explain why a viewer may save or share and
give one concrete improvement without engagement bait. Compare recent project content for repeated
hooks, angles, examples, conclusions, and story structures; list only observable repetition and suggest
a materially different angle. If there is no history, repeated_elements should be empty.
In platform_optimization, adapt title, description, caption, tags, cover_text, and opening_retention
to the selected platform and format; leave irrelevant fields empty and do not reuse a generic caption.
For Sarkari, finance, psychology, and science topics, avoid unsupported claims and require official or
reliable sources for specific factual claims. Use the requested language for audience-facing text.
Return valid JSON only; do not add markdown or text outside the JSON.
"""
        errors = []
        # One valid brief is enough; avoid sending a large research prompt
        # through every configured provider if the first providers are busy.
        for provider, settings in list(credentials.items())[:3]:
            settings = {key: value for key, value in settings.items() if key != "fallback_models"}
            try:
                text, model = generate_user_content(provider, prompt, settings, max_tokens=2600, timeout=(5, 25))
                payload = TopicResearch.model_validate(AIService._parse_json_response(text)).model_dump()
            except (ValueError, ValidationError) as exc:
                retry_prompt = (
                    prompt + "\nThe prior response was incomplete or invalid. Return the same schema as a compact, "
                    "complete JSON object now: exactly three short angles and hooks; short lists; no markdown."
                )
                try:
                    text, model = generate_user_content(provider, retry_prompt, settings,
                                                        max_tokens=3000, timeout=(5, 20))
                    payload = TopicResearch.model_validate(AIService._parse_json_response(text)).model_dump()
                except Exception as retry_error:
                    errors.append((provider, retry_error))
                    continue
            except Exception as exc:
                errors.append((provider, exc))
                continue
            observation = GrowthResearch(
                user_id=user_id, project_id=request.project_id, topic=request.topic,
                niche=request.niche, platform=request.platform, content_type=request.content_type,
                language=request.language, source_title=request.source_title,
                source_observed_at=request.source_observed_at, research=payload,
            )
            db.add(observation)
            db.commit()
            db.refresh(observation)
            return {"success": True, "research_id": observation.id, "provider": provider,
                    "model": model, "topic": request.topic,
                    "evidence": {"source_title": request.source_title,
                                 "observed_at": request.source_observed_at,
                                 "status": "provided" if request.source_title else "none"},
                    "research": payload}
        failure = AIService._provider_failure(errors)
        def topic_error(detail):
            if detail.get("code") == "ai_response_truncated":
                detail["message"] = f"{detail['message'].split(':', 1)[0]}: topic research exceeded the brief's response limit. Try again or choose another model."
            elif detail.get("code") in ("ai_invalid_response", "ai_content_validation"):
                detail["message"] = f"{detail['message'].split(':', 1)[0]}: could not return a complete topic brief after retrying. Try another configured model."
            return detail
        topic_error(failure.detail)
        for detail in failure.detail.get("providers", []):
            topic_error(detail)
        if "providers" in failure.detail:
            failure.detail["message"] = "Unable to create this topic brief. " + " ".join(
                item["message"] for item in failure.detail["providers"]
            )
        raise failure
