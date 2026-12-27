"""Local originality and production quality checks; not a platform decision."""
import hashlib
import re
from difflib import SequenceMatcher

from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.models.content import Content
from app.models.scene import Scene
from app.models.media import Media


def normalize(value):
    return " ".join(re.findall(r"\w+", (value or "").casefold()))


def script_similarity(left, right):
    a, b = normalize(left), normalize(right)
    if not a or not b:
        return 0.0
    if hashlib.sha256(a.encode()).digest() == hashlib.sha256(b.encode()).digest():
        return 1.0
    # Character and token similarity catch both copied passages and paraphrased structure.
    char_score = SequenceMatcher(None, a, b, autojunk=False).ratio()
    at, bt = set(a.split()), set(b.split())
    token_score = len(at & bt) / max(1, len(at | bt))
    return round(max(char_score, token_score), 4)


def assess_content(db: Session, content: Content, persist=True):
    own = db.query(Content).filter(Content.user_id == content.user_id, Content.id != content.id).all()
    comparisons = [(script_similarity(content.script, row.script), row) for row in own]
    similarity, similar = max(comparisons, default=(0.0, None), key=lambda pair: pair[0])
    hook = normalize(content.hook or (content.script or "").split(".")[0])
    repeated_hooks = [row.id for row in own if hook and hook == normalize(row.hook or (row.script or "").split(".")[0])]
    title_words = set(normalize(content.title).split())
    topic_repeats = [row.id for row in own if len(title_words & set(normalize(row.title).split())) >= 5]
    scenes = db.query(Scene).filter(Scene.content_id == content.id).all()
    reused, missing_license, irrelevant = [], [], []
    for scene in scenes:
        media = scene.media
        if not media:
            continue
        if media.license_status == "unknown" or not media.license_info:
            missing_license.append(media.id)
        identity = [Scene.media_id == media.id]
        if media.asset_id:
            identity.append(Media.asset_id == media.asset_id)
        if media.source_url:
            identity.append(Media.source_url == media.source_url)
        refs = db.query(Scene.id).join(Content, Scene.content_id == Content.id).join(Media, Scene.media_id == Media.id).filter(
            Content.user_id == content.user_id, Scene.content_id != content.id, or_(*identity)
        ).first()
        if refs:
            reused.append(media.id)
        target = normalize((scene.keyword or "") + " " + (scene.title or ""))
        visual = normalize(media.title or "")
        if target and visual and not (set(target.split()) & set(visual.split())):
            irrelevant.append(media.id)
    reasons, recommendations = [], []
    if not normalize(content.script):
        reasons.append("Script is empty.")
        recommendations.append("Add a complete script with a clear viewer takeaway.")
    if similarity >= 0.88:
        reasons.append(f"Script closely matches content #{similar.id} ({similarity:.0%}).")
        recommendations.append("Rewrite the angle, examples, structure, and conclusion before publishing.")
    if repeated_hooks:
        reasons.append(f"Hook repeats content #{repeated_hooks[0]}.")
        recommendations.append("Replace the opening with a specific question, observation, or original claim.")
    if topic_repeats:
        reasons.append(f"Topic wording is very close to content #{topic_repeats[0]}.")
        recommendations.append("Choose a distinct story, audience problem, or evidence-led angle.")
    if reused:
        reasons.append(f"{len(reused)} visual asset(s) were used in other content.")
        recommendations.append("Review repeated visuals and replace where they do not add a new context.")
    if missing_license:
        reasons.append(f"{len(missing_license)} asset(s) have no recorded license evidence.")
        recommendations.append("Check each provider's license and record the applicable terms before publishing.")
    if irrelevant:
        reasons.append(f"{len(irrelevant)} visual(s) may not match their scene keywords.")
        recommendations.append("Select scene-specific visuals that directly illustrate the narration.")
    if similarity >= 0.96 or not normalize(content.script):
        status = "BLOCKED"
    elif reasons:
        status = "NEEDS_IMPROVEMENT"
    else:
        status = "READY_FOR_REVIEW"
    report = {"status": status, "script_similarity": similarity, "similar_content_id": similar.id if similar and similarity else None,
              "repeated_hooks": repeated_hooks, "topic_repeats": topic_repeats, "visual_reuse": reused,
              "missing_license": missing_license, "visual_relevance_warnings": irrelevant,
              "reasons": reasons, "recommendations": recommendations,
              "note": "Internal quality signal only; not a YouTube monetization decision."}
    if persist:
        config = dict(content.generation_config or {})
        history = list(config.get("compliance_history") or [])
        history.append(report)
        config["compliance_report"] = report
        config["compliance_history"] = history[-20:]
        content.generation_config = config
        db.commit()
    return report
