from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import get_current_user_id

from app.schemas.content import (
    ContentCreate,
    ContentUpdate,
)

from app.services.content_service import ContentService
from app.models.content import Content
from app.services.compliance_service import assess_content
from fastapi import HTTPException

router = APIRouter(
    prefix="/api/content",
    tags=["Content"],
)


@router.get("/{content_id:int}/compliance")
def content_compliance(content_id: int, db: Session = Depends(get_db), user_id: int = Depends(get_current_user_id)):
    content = db.query(Content).filter_by(id=content_id, user_id=user_id).first()
    if not content:
        raise HTTPException(404, "Content not found.")
    return {"success": True, "report": assess_content(db, content)}


# ==========================================================
# Create Content
# ==========================================================

@router.post("/")
def create_content(
    request: ContentCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return ContentService.create(
        db=db,
        user_id=user_id,
        request=request,
    )


# ==========================================================
# Get All Contents
# ==========================================================

@router.get("/")
def get_all_contents(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    project_id: int | None = Query(default=None),
    platform: str | None = Query(default=None),
    content_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int | None = Query(default=None, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    summary: bool = Query(default=False),
):
    return ContentService.get_all(
        db=db,
        user_id=user_id,
        project_id=project_id,
        platform=platform,
        content_type=content_type,
        status=status,
        search=search,
        limit=limit,
        offset=offset,
        summary=summary,
    )


# ==========================================================
# Get Single Content
# ==========================================================

@router.get("/{content_id:int}")
def get_content(
    content_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return ContentService.get_by_id(
        db=db,
        content_id=content_id,
        user_id=user_id,
    )


# ==========================================================
# Get Contents By Project
# ==========================================================

@router.get("/project/{project_id}")
def get_project_contents(
    project_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return ContentService.get_project_contents(
        db=db,
        project_id=project_id,
        user_id=user_id,
    )


# ==========================================================
# Update Content
# ==========================================================

@router.put("/{content_id:int}")
def update_content(
    content_id: int,
    request: ContentUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return ContentService.update(
        db=db,
        content_id=content_id,
        user_id=user_id,
        request=request,
    )


# ==========================================================
# Delete Content
# ==========================================================

@router.delete("/{content_id:int}")
def delete_content(
    content_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    return ContentService.delete(
        db=db,
        content_id=content_id,
        user_id=user_id,
    )
