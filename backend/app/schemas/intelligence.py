from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class TopicResearchRequest(BaseModel):
    topic: str = Field(..., min_length=3, max_length=220)
    niche: str = Field(..., min_length=2, max_length=120)
    platform: str = Field(..., min_length=2, max_length=80)
    content_type: str = Field(..., min_length=2, max_length=80)
    language: str = Field(default="English", max_length=30)
    audience: str = Field(default="", max_length=240)
    project_id: Optional[int] = Field(default=None, gt=0)
    source_title: Optional[str] = Field(default=None, max_length=500)
    source_observed_at: Optional[datetime] = None
