from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.sql import func

from app.database import Base


class GrowthResearch(Base):
    __tablename__ = "growth_research"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True)
    topic = Column(String(220), nullable=False, index=True)
    niche = Column(String(120), nullable=False)
    platform = Column(String(80), nullable=False)
    content_type = Column(String(80), nullable=False)
    language = Column(String(30), nullable=False, default="English")
    source_title = Column(Text, nullable=True)
    source_observed_at = Column(DateTime(timezone=True), nullable=True)
    research = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
