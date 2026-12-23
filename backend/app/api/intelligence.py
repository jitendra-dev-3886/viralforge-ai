from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.database import get_db
from app.models.growth_research import GrowthResearch
from app.schemas.intelligence import TopicResearchRequest
from app.services.intelligence_service import IntelligenceService
from app.services.user_ai_settings import credentials_for

router = APIRouter(prefix="/api/intelligence", tags=["Growth intelligence"])


@router.post("/research")
def research_topic(request: TopicResearchRequest, db: Session = Depends(get_db),
                   user_id: int = Depends(get_current_user_id)):
    credentials = credentials_for(db, user_id)
    return IntelligenceService.research(db, user_id, request, credentials)


@router.get("/research")
def research_history(project_id: int | None = None, limit: int = Query(20, ge=1, le=100),
                     offset: int = Query(0, ge=0), db: Session = Depends(get_db),
                     user_id: int = Depends(get_current_user_id)):
    query = db.query(GrowthResearch).filter(GrowthResearch.user_id == user_id)
    if project_id is not None:
        query = query.filter(GrowthResearch.project_id == project_id)
    total = query.count()
    rows = query.order_by(GrowthResearch.created_at.desc()).offset(offset).limit(limit).all()
    return {"total": total, "items": [{
        "id": row.id, "project_id": row.project_id, "topic": row.topic, "niche": row.niche,
        "platform": row.platform, "content_type": row.content_type, "language": row.language,
        "source_title": row.source_title, "source_observed_at": row.source_observed_at,
        "research": row.research, "created_at": row.created_at,
    } for row in rows]}
